/* Local, single-utterance microphone capture. Invoke start from a user gesture. */
(() => {
  'use strict';
  const RATE = 24000;
  const SECONDS = 8;
  const release = stream => stream?.getTracks().forEach(track => track.stop());

  function encode(samples, count, sourceRate) {
    const step = sourceRate / RATE;
    const length = Math.min(SECONDS * RATE, Math.floor(count * RATE / sourceRate));
    if (!length) throw new Error('No microphone audio captured. Please try again.');
    const pcm = new Uint8Array(length * 2);
    const view = new DataView(pcm.buffer);
    for (let i = 0; i < length; i++) {
      const start = i * step;
      const index = Math.floor(start);
      let sample;
      if (step > 1) {
        // Average the input interval, including fractional edges at 44.1 kHz.
        const end = Math.min((i + 1) * step, count);
        let total = 0;
        for (let j = index; j < end; j++) {
          total += samples[j] * (Math.min(j + 1, end) - Math.max(j, start));
        }
        sample = total / step;
      } else {
        const next = samples[Math.min(index + 1, count - 1)];
        sample = samples[index] + (next - samples[index]) * (start - index);
      }
      const v = Math.max(-1, Math.min(1, sample));
      view.setInt16(i * 2, Math.round(v * (v < 0 ? 32768 : 32767)), true);
    }
    let binary = '';
    for (let i = 0; i < pcm.length; i += 8192) {
      binary += String.fromCharCode(...pcm.subarray(i, i + 8192));
    }
    return btoa(binary);
  }

  class KatCapture {
    constructor({ onReady, onError, onDone } = {}) {
      this.onReady = onReady;
      this.onError = onError;
      this.onDone = onDone;
      this.active = null;
    }

    start() {
      if (this.active) return;
      const c = this.active = { count: 0 };
      c.hide = () => this._fail(c, new DOMException('Recording cancelled.', 'AbortError'));
      c.visibility = () => { if (document.hidden) c.hide(); };
      window.addEventListener('pagehide', c.hide);
      document.addEventListener('visibilitychange', c.visibility);
      if (document.hidden) return c.hide();
      c.wait = setTimeout(() => this._fail(c, new Error('Microphone setup timed out. Please try again.')), 30000);
      return this._open(c).catch(error => this._fail(c, error));
    }

    async _open(c) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!window.isSecureContext || !Context || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('Open this private HTTPS page in Safari and allow microphone access.');
      }
      // Safari needs resume() while the button gesture is still active.
      const context = c.context = new Context();
      const resumed = context.resume();
      const capture = navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      }).then(stream => {
        if (this.active !== c) { release(stream); return; }
        c.stream = stream;
        const track = stream.getAudioTracks()[0];
        if (!track || track.readyState === 'ended') throw new Error('No active microphone.');
        track.onended = () => this._fail(c, new Error('Microphone disconnected.'));
      });
      await Promise.all([resumed, capture]);
      if (this.active !== c) return;
      if (document.hidden) return c.hide();
      if (context.state !== 'running') throw new Error('Microphone audio is paused. Please try again.');
      const rate = c.rate = context.sampleRate;
      if (!Number.isFinite(rate) || rate <= 0 || rate > 384000) throw new Error('Unsupported microphone sample rate.');
      c.samples = new Float32Array(Math.floor(rate * SECONDS));
      c.source = context.createMediaStreamSource(c.stream);
      // This isolated page disallows dynamically loaded worklets. One input
      // channel requests a mono mix; the output remains silent to prevent echo.
      const processor = c.processor = context.createScriptProcessor(1024, 1, 1);
      processor.onaudioprocess = event => {
        if (this.active !== c) return;
        if (document.hidden) return c.hide();
        event.outputBuffer.getChannelData(0).fill(0);
        const input = event.inputBuffer.getChannelData(0);
        const n = Math.min(input.length, c.samples.length - c.count);
        c.samples.set(input.subarray(0, n), c.count);
        c.count += n;
        if (c.count === c.samples.length) this.finish();
      };
      c.source.connect(processor);
      processor.connect(context.destination);
      clearTimeout(c.wait);
      c.cutoff = setTimeout(() => { if (this.active === c) this.finish(); }, SECONDS * 1000);
      this.onReady?.();
    }

    _release(c) {
      this.active = null;
      clearTimeout(c.wait);
      clearTimeout(c.cutoff);
      window.removeEventListener('pagehide', c.hide);
      document.removeEventListener('visibilitychange', c.visibility);
      if (c.processor) c.processor.onaudioprocess = null;
      c.stream?.getAudioTracks().forEach(track => { track.onended = null; });
      release(c.stream);
      try { c.source?.disconnect(); } catch (_) {}
      try { c.processor?.disconnect(); } catch (_) {}
      try { c.context?.close().catch(() => {}); } catch (_) {}
    }

    _fail(c, error) {
      if (this.active !== c) return;
      this._release(c);
      this.onError?.(error);
    }

    cancel() {
      if (this.active) this._release(this.active);
    }

    finish() {
      const c = this.active;
      if (!c) return;
      if (document.hidden) return c.hide();
      this._release(c);
      let data;
      try {
        if (!c.count) throw new Error('No microphone audio captured. Please try again.');
        data = encode(c.samples, c.count, c.rate);
      } catch (error) {
        this.onError?.(error);
        return;
      }
      this.onDone?.(data);
    }
  }
  window.KatCapture = KatCapture;
})();
