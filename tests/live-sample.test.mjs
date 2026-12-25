import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { liveSample } from '../pilot/live-sample.mjs';

const config = { apiKey: 'mock-key', instructions: 'Dubai branch only.', greeting: 'Hello Dubai!' };
function setup(t, options = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const ws = new EventEmitter();
  const sent = [];
  ws.send = value => sent.push(JSON.parse(value));
  ws.terminate = () => { ws.terminated = true; };
  ws.close = () => { ws.closed = true; };
  const event = (type, delta) => ws.emit('message', Buffer.from(JSON.stringify({ type, delta })));
  const result = liveSample({ ...config, ...options, socketFactory: (url, settings) => {
    ws.url = url;
    ws.settings = settings;
    return ws;
  } });
  ws.emit('open');
  return { result, ws, sent, event, tick: ms => t.mock.timers.tick(ms) };
}

test('speaker check sends only silence after startup, then waits for final captions and close', async t => {
  const { ws, result, sent, event, tick } = setup(t);
  assert.equal(ws.url, 'wss://api.openai.com/v1/live/sessions');
  assert.deepEqual(ws.settings.headers, { Authorization: 'Bearer mock-key' });
  assert.equal(ws.settings.followRedirects, false);
  assert.equal(sent.length, 1);
  const { type, session } = sent[0];
  assert.equal(type, 'session.start');
  assert.equal(session.model, 'gpt-live-1.2');
  assert.equal(session.store, false);
  assert.deepEqual(session.delegation, {type:'client'});
  assert.deepEqual(session.audio.format, { type: 'audio/pcm', rate: 24000 });
  assert.equal(session.input, undefined);
  assert.ok(!JSON.stringify(sent).includes(config.apiKey));
  tick(100);
  assert.equal(sent.length, 1);
  event('session.started');
  event('session.started');
  tick(49);
  assert.equal(sent.length, 3);
  assert.equal(sent[1].type,'session.instructions.append');
  assert.match(sent[1].content,/<say>Hello Dubai!<\/say>/);
  tick(1);
  assert.equal(sent.length, 4);
  for (const item of sent.slice(2)) {
    assert.equal(item.type, 'session.input_audio.append');
    assert.deepEqual(Buffer.from(item.audio, 'base64'), Buffer.alloc(2400));
  }
  const audio = bytes => event('session.output_audio.delta', bytes.toString('base64'));
  audio(Buffer.alloc(4800));
  audio(Buffer.alloc(2400, 5));
  tick(900);
  audio(Buffer.alloc(2400));
  audio(Buffer.alloc(2400, 7));
  event('session.output_transcript.delta', ' Hello');
  tick(1399);
  assert.notEqual(sent.at(-1).type, 'session.close');
  audio(Buffer.alloc(4800));
  tick(1);
  assert.equal(sent.at(-1).type, 'session.close');
  assert.ok(!ws.closed);
  event('session.output_transcript.delta', ' Dubai!');
  event('session.closed');
  const response = await result;
  assert.equal(response.text, 'Hello Dubai!');
  assert.equal(response.heard, '');
  assert.deepEqual(Buffer.from(response.audio, 'base64'),
    Buffer.concat([0,5,0,7,0].map(x => Buffer.alloc(2400, x))));
  assert.ok(ws.closed && !ws.terminated);
});

test('microphone sample sends padded frames in order followed by silence, no greeting', async t => {
  const pcm = Buffer.concat([Buffer.alloc(2400, 1), Buffer.alloc(42, 2)]);
  const { result, sent, event, tick } = setup(t, { pcm });
  assert.equal(sent[0].session.input, undefined);
  assert.match(sent[0].session.instructions, /Dubai branch only/);
  assert.ok(!JSON.stringify(sent).includes(config.greeting));
  event('session.started');
  tick(50);
  tick(50);
  assert.deepEqual(Buffer.concat(sent.slice(1).map(x => Buffer.from(x.audio, 'base64'))),
    Buffer.concat([pcm, Buffer.alloc(7200 - pcm.length)]));
  event('session.input_transcript.delta', 'My ');
  event('session.input_transcript.delta', 'size?');
  event('session.output_transcript.delta', 'Which size?');
  const audio = Buffer.alloc(2400, 8).toString('base64');
  event('session.output_audio.delta', audio);
  tick(1400);
  event('session.closed');
  assert.deepEqual(await result, { audio, text: 'Which size?', heard: 'My size?' });
});

test('invalid input never opens the socket', async () => {
  let attempts = 0;
  const invoke = args => liveSample({ ...config, ...args, socketFactory: () => { attempts++; } });
  for (const pcm of [null, 'x', Buffer.alloc(0), Buffer.alloc(3), Buffer.alloc(384002)])
    await assert.rejects(invoke({ pcm }), { code: 'invalid_pcm' });
  await assert.rejects(invoke({ apiKey: '' }), { code: 'missing_api_key' });
  await assert.rejects(invoke({ signal: AbortSignal.abort() }), { code: 'cancelled' });
  assert.equal(attempts, 0);
});

test('longest input ends by ten seconds after speech and silent output fails cleanly', async t => {
  const { result, sent, event, tick } = setup(t, { pcm: Buffer.alloc(384000, 1) });
  event('session.started');
  event('session.output_audio.delta', Buffer.alloc(2400).toString('base64'));
  for (let i = 0; i < 359; i++) tick(50);
  assert.equal(sent.filter(x => x.type === 'session.input_audio.append').length, 360);
  tick(50);
  assert.equal(sent.at(-1).type, 'session.close');
  event('session.closed');
  await assert.rejects(result, { code: 'live_answer' });
});

test('abort stops audio immediately and closes only once, even if the server never acknowledges', async t => {
  const ctl = new AbortController();
  const { result, ws, sent, event, tick } = setup(t, { signal: ctl.signal });
  event('session.started');
  ctl.abort();
  tick(1000);
  await assert.rejects(result, { code: 'cancelled' });
  assert.ok(ws.terminated);
  assert.deepEqual(sent.map(e => e.type), ['session.start', 'session.instructions.append', 'session.input_audio.append', 'session.close']);
});

test('missing startup acknowledgment times out without sending audio', async t => {
  const { result, ws, sent, tick } = setup(t);
  tick(8000);
  await assert.rejects(result, { code: 'live_timeout' });
  assert.ok(ws.terminated);
  assert.equal(sent.length, 1);
});

test('provider errors are sanitized and credentials never appear in returned errors', async t => {
  const { result, ws } = setup(t);
  ws.emit('message', JSON.stringify({ type: 'error', error: { message: 'mock-key private detail' } }));
  await assert.rejects(result, { code: 'live_rejected', message: 'live_rejected' });
  assert.ok(ws.terminated);
});

test('access errors return scope names alone', async t=>{
  const {result,ws}=setup(t);
  ws.emit('message',JSON.stringify({type:'error',error:{code:'missing_scope',message:'Requires api.live.read. Details: mock-key.'}}));
  await assert.rejects(result, e=>e.tag==='start_missing_scope'&&e.required.join()==='api.live.read'&&!JSON.stringify(e).includes('mock-key'));
});
