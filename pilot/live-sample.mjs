import WebSocket from 'ws';

const endpoint = 'wss://api.openai.com/v1/live/sessions';
const frameMs = 50, bytesPerSecond = 24000 * 2, frameBytes = bytesPerSecond * frameMs / 1000;
const silence = Buffer.alloc(frameBytes).toString('base64');
const failure = (code, status = 502) => Object.assign(new Error(code), { code, status });
// Keep only permission identifiers. No message, key, request or account id.
export function requiredScopes(message){
  const names=String(message??'').toLowerCase().match(/\b(?:[a-z][a-z_]{0,35}\.){1,5}(?:read|write|request|create|access|use|execute|invoke|run|manage|list|send|generate|inference)\b/g)||[];
  return [...new Set(names)].slice(0,6);
}
const timeout = () => failure('live_timeout', 504);
const connect = (url, options) => new WebSocket(url, options);

// The owner can request only the server's fixed greeting. Nothing is recorded.
export async function liveSample({ apiKey, greeting, signal, socketFactory = connect }) {
  if (signal?.aborted) throw failure('cancelled', 408);
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw failure('missing_api_key', 503);
  if (!greeting?.trim()) throw failure('live_rejected');
  const session = {
    model: 'gpt-live-1.2', store: false, delegation: { type: 'client' },
    audio: { format: { type: 'audio/pcm', rate: 24000 } },
    instructions: 'You are the voice assistant for Khalid Amin Tyres. Wait for the instruction to read a greeting, speak only that line in its original language, then stay silent. Never delegate.'
  };

  let ws;
  try {
    ws = socketFactory(endpoint, {
      headers: { Authorization: 'Bearer ' + apiKey.trim() },
      perMessageDeflate: false, maxPayload: 1024 * 1024, followRedirects: false
    });
  } catch { throw failure('live_network'); }

  return new Promise((resolve, reject) => {
    const output = Buffer.alloc(12 * bytesPerSecond);
    let head = -1, tail = 0, length = 0;
    let text = '', started = false, closing = false, done = false;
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
      resolve({ audio: clip.toString('base64'), text: text.trim() });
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
      deadline = setTimeout(() => finish(timeout()), 5000);
      send({ type: 'session.close' });
    }
    function feed() {
      if (done || closing) return;
      tick = setTimeout(feed, frameMs);
      send({ type: 'session.input_audio.append', audio: silence });
    }
    function collect(delta) {
      if (typeof delta !== 'string') return close(failure('live_answer'));
      const data = Buffer.from(delta, 'base64');
      if (!data.length || data.length % 2 || data.toString('base64') !== delta)
        return close(failure('live_answer'));
      const count = Math.min(data.length, output.length - length);
      data.copy(output, length, 0, count);
      const previous = tail;
      for (let i = 0; i < count; i += 2) {
        if (Math.abs(data.readInt16LE(i)) <= 96) continue;
        if (head < 0) head = length + i;
        tail = length + i + 2;
      }
      length += count;
      if (length >= output.length) return close();
      // Live has no audio.done event. Wait for a pause after the last audible chunk.
      if (!closing && tail > previous) {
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
        const missing = [event.error?.code, event.error?.type].includes('missing_scope');
        if(missing){
          const denied=failure('missing_scope',503);
          denied.scopes=requiredScopes(event.error?.message);
          return close(denied);
        }
        return close(failure('live_rejected'));
      }
      if (type === 'session.closed') return finish(closing ? null : failure('live_answer'), true);
      if (type === 'session.started' && !started) {
        started = true;
        clearTimeout(deadline);
        deadline = setTimeout(() => close(), 12000);
        send({type:'session.instructions.append',delegation_id:null,
          content:'Read the following exactly, without an introduction or explanation: <say>'+greeting.trim()+'</say>'});
        return feed();
      }
      if (!started) return;
      if (type === 'session.output_audio.delta') return collect(event.delta);
      if (typeof event.delta !== 'string') return;
      if (type === 'session.output_transcript.delta') text = (text + event.delta).slice(0, 4096);
    });
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });
}
