/* GPT-Live WebRTC transport. No keys, call recordings or third-party relays in the browser. */
(() => {
  'use strict';
  let serial = 0;
  const problem = (message, code, status) => Object.assign(new Error(message), { code, status });
  const stopTracks = stream => stream?.getTracks().forEach(track => track.stop());

  // Wait for a full non-trickle SDP offer. Stop this listener if the user cancels.
  function gather(peer, signal) {
    if (peer.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve, reject) => {
      // The browser keeps gathering after the offer. Do not stall on slow networks.
      const timer = setTimeout(() => done(), 4000);
      function done(error) {
        clearTimeout(timer);
        peer.removeEventListener('icegatheringstatechange', check);
        signal.removeEventListener('abort', abort);
        if (error) reject(error); else resolve();
      }
      function check() { if (peer.iceGatheringState === 'complete') done(); }
      function abort() { done(new DOMException('Call ended.', 'AbortError')); }
      peer.addEventListener('icegatheringstatechange', check);
      signal.addEventListener('abort', abort, { once: true });
      if (signal.aborted) abort(); else check();
    });
  }

  class KatVoiceClient {
    constructor(options = {}) {
      this.options = options;
      this.audio = options.audio || new Audio();
      this.audio.autoplay = true;
      this.audio.setAttribute('playsinline', '');
      this.audio.setAttribute('webkit-playsinline', '');
      this.state = 'idle';
      this.sessionId = null;
      this.muted = false;
      this.call = null;
    }
    _emit(key, arg) {
      try { this.options[key]?.(arg); }
      catch (_) { /* A rendering failure must not prevent microphone cleanup. */ }
    }
    _state(state) {
      if (this.state === state) return;
      this.state = state;
      this._emit('onState', state);
    }
    _session(id) {
      if (typeof id === 'string' && id && id !== this.sessionId) {
        this.sessionId = id;
        this._emit('onSession', id);
      }
    }
    async play() {
      const c = this.call;
      if (!c?.remote) return false;
      try {
        await this.audio.play();
        return this.call === c;
      } catch (_) {
        if (this.call === c) this._emit('onAudioBlocked');
        return false;
      }
    }
    send(event) {
      const dc = this.call?.channel;
      if (dc?.readyState !== 'open') return false;
      try { dc.send(JSON.stringify(event)); return true; }
      catch (_) { return false; }
    }
    mute(value = true) {
      // Disable capture at source, not just playback. WebRTC keeps sending silence.
      this.muted = !!value;
      this.call?.mic?.getAudioTracks().forEach(track => { track.enabled = !this.muted; });
      return this.muted;
    }
    start(fields = {}) {
      if (this.call) return this.call.promise;
      const c = { n: ++serial, controller: new AbortController(), capsules: {}, ready: false, counter: 0 };
      c.promise = new Promise((resolve, reject) => { c.resolve = resolve; c.reject = reject; });
      this.call = c;
      this._last = c.n;
      this.sessionId = null;
      this.muted = false;
      c.onHide = () => { if (this.call === c) this._finish(c, null, true); };
      c.onVisibility = () => { if (document.hidden) c.onHide(); };
      window.addEventListener('pagehide', c.onHide);
      document.addEventListener('visibilitychange', c.onVisibility);
      c.setupTimer = setTimeout(() => this._finish(c, problem('Connection timed out. Please retry.', 'startup_timeout')), this.options.timeoutMs || 45000);
      this._state(fields.listenOnly === true ? 'connecting' : 'requesting');
      if (this.call === c) this._connect(c, fields).catch(error => this._finish(c, error));
      return c.promise;
    }
    async _connect(c, { listenOnly, ...fields }) {
      const speakerOnly = listenOnly === true;
      if (!window.isSecureContext || !window.RTCPeerConnection) {
        throw problem('Open this private HTTPS page directly in Safari.', 'unsupported');
      }
      if (!speakerOnly && !navigator.mediaDevices?.getUserMedia) {
        throw problem('Open this private HTTPS page directly in Safari and allow microphone access.', 'unsupported');
      }
      // Called before the first await, directly in the start button's user gesture.
      // An empty stream produces no sound. On iOS retry with the actual audio track.
      this.audio.srcObject = new MediaStream();
      this.audio.play().catch(() => {});
      if (!speakerOnly) {
        const mic = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false
        });
        if (this.call !== c) { stopTracks(mic); return; }
        c.mic = mic;
        const tracks = mic.getAudioTracks();
        if (!tracks.length || tracks[0].readyState === 'ended') throw problem('No active microphone.', 'no_mic');
      }
      this._state('connecting');
      if (this.call !== c) return;
      const peer = c.peer = new RTCPeerConnection();
      const fail = error => this._finish(c, error);
      const lost = () => fail(problem('Voice connection lost. Please reconnect.', 'disconnected'));
      peer.ontrack = event => {
        if (this.call !== c || event.track.kind !== 'audio') return;
        c.remote = new MediaStream([event.track]);
        this.audio.srcObject = c.remote;
        void this.play();
      };
      // The speaker check negotiates audio with no local track or microphone access.
      if (speakerOnly) peer.addTransceiver('audio', { direction: 'sendrecv' });
      for (const track of c.mic?.getAudioTracks() || []) {
        track.enabled = !this.muted;
        track.onended = () => fail(problem('Microphone disconnected.', 'mic_ended'));
        peer.addTrack(track, c.mic);
      }
      const check = () => {
        if (this.call !== c) return;
        const states = [peer.connectionState, peer.iceConnectionState];
        if (states.includes('failed') || states.includes('closed')) return lost();
        if (states.includes('disconnected')) {
          if (c.ready) this._state('disconnected');
          if (!c.recovery) c.recovery = setTimeout(lost, 7000);
        } else if (states.includes('connected') || states.includes('completed')) {
          clearTimeout(c.recovery);
          c.recovery = null;
          if (c.ready) this._state('connected');
        }
      };
      peer.onconnectionstatechange = peer.oniceconnectionstatechange = check;
      const dc = c.channel = peer.createDataChannel('oai-events');
      dc.onclose = dc.onerror = lost;
      dc.onmessage = e => {
        if (this.call !== c) return;
        let event;
        try { event = JSON.parse(e.data); } catch (_) { return; }
        if (typeof event?.type !== 'string') return;
        if (event.type === 'session.started') {
          clearTimeout(c.setupTimer);
          c.ready = true;
          this._session(event.session?.id);
          if (this.call !== c) return;
          this._state('connected');
          c.resolve(this.sessionId);
        } else if (event.type === 'session.input_transcript.delta' || event.type === 'session.output_transcript.delta') {
          this._caption(c, event);
        }
        this._emit('onEvent', event);
        if (event.type === 'session.closed') this._finish(c, null, true);
        if (event.type === 'error' || event.type === 'session.error') {
          const code=[event.error?.code,event.error?.type].includes('missing_scope')?'missing_scope':event.error?.code;
          const needed=code==='missing_scope'?String(event.error?.message||'').toLowerCase().match(/\b(?:[a-z][a-z_]{0,35}\.){1,5}(?:read|write|request|create|access|use|execute|invoke|run|manage|list|send|generate|inference)\b/g):null;
          fail(problem(needed?.slice(0,6).join(' ')||'Live voice service error.', code || 'live_error'));
        }
      };
      const offer = await peer.createOffer();
      if (this.call !== c) return;
      await peer.setLocalDescription(offer);
      if (this.call !== c) return;
      const signal = c.controller.signal;
      await gather(peer, signal);
      if (this.call !== c) return;
      const sdp = peer.localDescription?.sdp;
      if (!sdp) throw problem('Could not prepare microphone audio.', 'missing_offer');
      const headers = typeof this.options.headers === 'function' ? this.options.headers() : this.options.headers;
      const res = await fetch(this.options.endpoint || '/api/voice', {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', mode: 'same-origin', referrerPolicy: 'same-origin', redirect: 'error',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, sdp }), signal
      });
      const body = await res.text();
      if (this.call !== c) return;
      let result;
      try { result = JSON.parse(body); } catch (_) { result = {}; }
      if (!res.ok) {
        const message = typeof result?.error === 'string' ? result.error : result?.error?.message || result?.message;
        throw problem(message || 'Unable to start voice session (' + res.status + ').', result?.code || result?.error?.code || 'session_http', res.status);
      }
      const answer = result?.transport?.sdp || result?.sdp || result?.answer?.sdp || body;
      if (typeof answer !== 'string' || !/^v=0[\r\n]/.test(answer)) {
        throw problem('Missing voice connection details. Check that you are signed in.', 'missing_answer');
      }
      this._emit("onSnapshot", { picks: result?.picks, asOf: result?.asOf });
      this._session(result?.session?.id || result?.sessionId || result?.session_id || res.headers.get('X-Session-Id'));
      if (this.call !== c) return;
      // POST /v1/live/sessions already starts the session. Wait for session.started.
      await peer.setRemoteDescription({ type: 'answer', sdp: answer });
    }
    _caption(c, event) {
      if (typeof event.delta !== 'string' || !event.delta) return;
      const role = event.type === 'session.input_transcript.delta' ? 'user' : 'assistant';
      const start = Number.isFinite(event.start_ms) ? event.start_ms : performance.now();
      const end = Number.isFinite(event.end_ms) ? event.end_ms : start;
      // Live is full duplex and has no end-of-turn event. Group each speaker independently.
      let line = c.capsules[role];
      if (!line || start - line.endMs > 1300 || line.text.length > 800) {
        if (line) this._emit('onTranscript', { ...line, final: true });
        line = c.capsules[role] = { role, id: 'voice-' + c.n + '-' + ++c.counter, text: '', startMs: start };
      }
      line.text += event.delta;
      line.endMs = end;
      this._emit('onTranscript', { ...line, final: false });
    }
    _finish(c, error = null, immediate = false) {
      if (!c || this.call !== c) return;
      const dc = c.channel;
      const closing = c.ready && dc?.readyState === 'open' && this.send({ type: 'session.close' });
      this.call = null;
      clearTimeout(c.setupTimer);
      clearTimeout(c.recovery);
      c.controller.abort();
      window.removeEventListener('pagehide', c.onHide);
      document.removeEventListener('visibilitychange', c.onVisibility);
      c.mic?.getTracks().forEach(t => { t.onended = null; });
      stopTracks(c.mic);
      this.audio.pause();
      this.audio.srcObject = null;
      this.muted = false;
      if (c.peer) c.peer.ontrack = c.peer.onconnectionstatechange = c.peer.oniceconnectionstatechange = null;
      let timeout;
      const dispose = () => {
        clearTimeout(timeout);
        if (dc) {
          dc.onclose = dc.onerror = dc.onmessage = null;
          dc.close();
        }
        stopTracks(c.remote);
        c.peer?.close();
      };
      if (closing && !immediate) {
        // Stop local audio now; keep only the old transport while final usage drains.
        dc.onclose = dc.onerror = dispose;
        dc.onmessage = e => {
          let event;
          try { event = JSON.parse(e.data); } catch (_) { return; }
          if (event?.type !== 'session.closed') return;
          if (!this.call && c.n === this._last) this._emit('onEvent', event);
          dispose();
        };
        timeout = setTimeout(dispose, 15000);
      } else dispose();
      for (const line of Object.values(c.capsules)) this._emit('onTranscript', { ...line, final: true });
      if (!c.ready) c.reject(error || new DOMException('Call ended.', 'AbortError'));
      this._state(error ? 'error' : 'ended');
      if (error) this._emit('onError', error);
    }
    stop() { this._finish(this.call); }
  }
  window.KatVoiceClient = KatVoiceClient;
})();
