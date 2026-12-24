// Server-only. Accept an authenticated browser's audio SDP offer, never arbitrary
// API options. The caller supplies the branch, its approved snapshot and greeting
// through server-generated strings. The browser must not supply those strings.
const LIVE_ENDPOINT = 'https://api.openai.com/v1/live/sessions';

function liveError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

export function validAudioOffer(sdp) {
  if (typeof sdp !== 'string' || sdp.length > 65536 || !/^v=0\r?\n/.test(sdp)) return false;
  if (/[^\x09\x0a\x0d\x20-\x7e]/.test(sdp)) return false;
  // Permit the browser's audio and WebRTC data channel only. Do not negotiate video.
  const media = sdp.split(/\r?\n/).filter(line => /^m=/i.test(line));
  return media.filter(line => /^m=audio /.test(line)).length === 1 &&
    media.filter(line => /^m=application /.test(line)).length <= 1 &&
    media.every(line => /^m=(audio|application) /.test(line));
}

export async function createLiveSession({
  apiKey, sdp, instructions, greeting, signal, fetchImpl = fetch
}) {
  if (!validAudioOffer(sdp)) {
    throw liveError(400, 'invalid_sdp', 'A valid audio-only WebRTC offer is required.');
  }
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw liveError(503, 'missing_api_key', 'The pilot needs a server API key.');
  }
  if (typeof instructions !== 'string' || !instructions.trim()) {
    throw liveError(503, 'missing_instructions', 'Branch guidance is unavailable.');
  }
  const session = {
    model: 'gpt-live-1.2',
    store: false,
    speech_eagerness: 'low',
    instructions: instructions.trim() + '\nDo not delegate. No external tools or live actions are available. Use only the supplied branch snapshot for product facts, prices and availability. If a requested fact is missing or uncertain, ask for clarification or refer to staff. Never claim to have made a booking, sale, transfer or stock change.',
    client: { data_channel: { allowed_client_events: ['session.close'] } }
  };
  if (typeof greeting === 'string' && greeting.trim()) {
    session.input = [{
      role: 'developer', type: 'message',
      content: [{ type: 'input_text', text: 'Immediately greet the caller once, in the language and wording below. Then pause and listen.\n' + greeting.trim() }]
    }];
  }
  const ac = new AbortController();
  const abort = () => ac.abort();
  const timer = setTimeout(abort, 15000);
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  try {
    const res = await fetchImpl(LIVE_ENDPOINT, {
      method: 'POST', redirect: 'error', signal: ac.signal,
      headers: { Authorization: 'Bearer ' + apiKey.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ session, transport: { type: 'webrtc', sdp } })
    });
    if (!res.ok) {
      // Never return provider text, credentials or SDP in errors.
      if (res.status === 429) throw liveError(429, 'live_limit', 'Check the pilot API credit balance and rate limits.');
      if ([401, 403, 404].includes(res.status)) throw liveError(503, 'live_access', 'Check the pilot API key and GPT-Live access.');
      if (res.status === 400 || res.status === 422) throw liveError(502, 'live_rejected', 'GPT-Live rejected the session settings or audio offer.');
      throw liveError(502, 'live_unavailable', 'GPT-Live is currently unavailable.');
    }
    const result = await res.json();
    const answer = result?.transport?.sdp;
    const sessionId = result?.session?.id;
    if (result?.transport?.type !== 'webrtc' || typeof answer !== 'string' ||
        !/^v=0\r?\n/.test(answer) || typeof sessionId !== 'string' || !sessionId) {
      throw liveError(502, 'live_answer', 'No valid WebRTC answer was returned.');
    }
    return { sdp: answer, sessionId };
  } catch (error) {
    if (ac.signal.aborted) throw liveError(504, 'live_timeout', 'The voice connection timed out.');
    if (error instanceof Error && Number.isInteger(error.status) && /^live_/.test(error.code)) throw error;
    throw liveError(502, 'live_network', 'The voice service could not be reached.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
