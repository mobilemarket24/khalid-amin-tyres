import WebSocket from 'ws';

const endpoint = 'wss://api.openai.com/v1/live/sessions';
const frameMs = 50, bytesPerSecond = 24000 * 2, frameBytes = bytesPerSecond * frameMs / 1000;
const silence = Buffer.alloc(frameBytes).toString('base64');
const failure = (code, status = 502) => Object.assign(new Error(code), { code, status });
const timeout = () => failure('live_timeout', 504);
const connect = (url, options) => new WebSocket(url, options);

// A single bounded turn. No client-controlled settings, delegation, or recording.
export async function liveSample({ apiKey, instructions, greeting, signal, pcm, socketFactory = connect }) {
  const speaker = pcm === undefined;
  if (signal?.aborted) throw failure('cancelled', 408);
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw failure('missing_api_key', 503);
  if (!instructions?.trim() || (speaker && !greeting?.trim())) throw failure('missing_instructions', 503);
  if (!speaker && (!Buffer.isBuffer(pcm) || !pcm.length || pcm.length % 2 || pcm.length > 8 * bytesPerSecond))
    throw failure('invalid_pcm', 400);

  const session = {
    model: 'gpt-live-1.2', store: false, delegation: { type: 'client' },
    audio: { format: { type: 'audio/pcm', rate: 24000 } },
    instructions: instructions.trim() + '\nNever delegate. No tools or external actions are available. ' +
      (speaker ? 'For this speaker check, immediately say only the supplied greeting once, then stay silent.'
        : 'Do not greet or introduce yourself. Listen to the entire question, then give one brief spoken answer under eight seconds. Then stay silent.')
  };
  if (speaker) {
    session.instructions = 'You are the voice assistant for Khalid Amin Tyres. Wait for the instruction to read a greeting, speak only that line in its original language, then stay silent. Never delegate.';
  }

  let ws;
  try {
    ws = socketFactory(endpoint, {
      headers: { Authorization: 'Bearer ' + apiKey.trim() },
      perMessageDeflate: false, maxPayload: 1024 * 1024, followRedirects: false
    });
  } catch { throw failure('live_network'); }

  return new Promise((resolve, reject) => {
    const input = pcm ?? Buffer.alloc(0);
    const output = Buffer.alloc(19 * bytesPerSecond);
    let head = -1, tail = 0, length = 0, offset = 0;
    let text = '', heard = '', started = false, closing = false, done = false;
    let tick, quiet, pendingError;
    let deadline = setTimeout(() => finish(timeout()), 8000);
    const abort = () => close(failure('cancelled', 408));
    const lost = () => finish(failure('live_network'));

    function clearTimers() {
      clearTimeout(tick);
      clearTimeout(quiet);
      clearTimeout(deadline);
    }
    function finish(error, confirmed = false) {
      if (done) return;
      done = true;
      clearTimers();
      signal?.removeEventListener('abort', abort);
      if (confirmed) ws.close();
      else ws.terminate();
      if (pendingError || error) return reject(pendingError || error);
      if (head < 0) return reject(failure('live_answer'));
      // Leave a small margin around speech and preserve all interior pauses.
      const clip = output.subarray(Math.max(0, head - frameBytes), Math.min(length, tail + frameBytes));
      resolve({ audio: clip.toString('base64'), text: text.trim(), heard: heard.trim() });
    }
    function send(event) {
      try { ws.send(JSON.stringify(event)); } catch { lost(); }
    }
    function close(error) {
      if (done) return;
      pendingError ||= error;
      if (!started) return finish(error);
      if (closing) return;
      closing = true;
      clearTimers();
      deadline = setTimeout(() => finish(timeout()), 1000);
      send({ type: 'session.close' });
    }
    function feed() {
      if (done || closing) return;
      let audio = silence;
      if (offset < input.length) {
        const frame = Buffer.alloc(frameBytes);
        offset += input.copy(frame, 0, offset, offset + frameBytes);
        audio = frame.toString('base64');
      }
      tick = setTimeout(feed, frameMs);
      send({ type: 'session.input_audio.append', audio });
    }
    function collect(delta) {
      if (typeof delta !== 'string') return close(failure('live_answer'));
      const data = Buffer.from(delta, 'base64');
      if (!data.length || data.length % 2 || length + data.length > output.length || data.toString('base64') !== delta)
        return close(failure('live_answer'));
      data.copy(output, length);
      const previous = tail;
      for (let i = 0; i < data.length; i += 2) {
        if (Math.abs(data.readInt16LE(i)) <= 96) continue;
        if (head < 0) head = length + i;
        tail = length + i + 2;
      }
      length += data.length;
      // Live has no audio.done event. Wait for a pause after the last audible chunk.
      if (!closing && tail > previous && offset >= input.length) {
        clearTimeout(quiet);
        quiet = setTimeout(() => close(), 1400);
      }
    }
    ws.on('error', lost);
    ws.on('close', lost);
    ws.on('unexpected-response', (_request, response) => {
      const status = response.statusCode;
      response.destroy();
      finish(status === 429 ? failure('live_limit', 429) :
        [401,403,404].includes(status) ? failure('live_access', 503) : failure('live_unavailable'));
    });
    ws.on('open', () => { if (!done) send({ type: 'session.start', session }); });
    ws.on('message', raw => {
      if (done) return;
      let event;
      try { event = JSON.parse(raw.toString()); } catch { return close(failure('live_answer')); }
      const type = event?.type;
      if (type === 'error' || type === 'session.error') {
        const code = event.error?.code ?? event.error?.type;
        // Expose only a short, machine-readable error tag to the owner.
        // Never send event bodies, raw messages, SDP or tokens to the page.
        const tag = typeof code === 'string' && /^[a-z][a-z_]{2,55}$/.test(code) ? code : 'rejected';
        const stage = !started?'start':closing?'end':head>=0?'output':'stream';
        const error = failure('live_rejected');
        error.tag=stage+'_'+tag;
        if(tag==='missing_scope'){
          const scopes=String(event.error?.message||'').match(/\bapi\.[a-z_]+(?:\.[a-z_]+){0,4}\b/g) || [];
          error.required=[...new Set(scopes)].filter(x=>x.length<60).slice(0,4);
        }
        return close(error);
      }
      if (type === 'session.closed') return finish(closing ? null : failure('live_answer'), true);
      if (type === 'session.started' && !started) {
        started = true;
        clearTimeout(deadline);
        deadline = setTimeout(() => close(), 10000 + Math.ceil(input.length / frameBytes) * frameMs);
        if(speaker)send({type:'session.instructions.append',delegation_id:null,
          content:'Read the following exactly, without an introduction or explanation: <say>'+greeting.trim()+'</say>'});
        return feed();
      }
      if (!started) return;
      if (type === 'session.output_audio.delta') return collect(event.delta);
      if (typeof event.delta !== 'string') return;
      if (type === 'session.output_transcript.delta') text = (text + event.delta).slice(0, 4096);
      if (type === 'session.input_transcript.delta') heard = (heard + event.delta).slice(0, 4096);
    });
    signal?.addEventListener('abort', abort, { once: true });
  });
}
