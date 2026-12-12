import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh} from './mesh.mjs';

test('a pair creates one offer and sends only on open channels', async () => {
  const signals = [], messages = [];
  const channel = {readyState: 'connecting', send: x => messages.push(x)};
  const pc = {createDataChannel: () => channel, setLocalDescription() {}, close() {this.closed = true;}};
  const bus = {postMessage: x => signals.push(x), close() {}};
  const mesh = new Mesh(bus, () => {}, () => {}, () => pc);
  assert.equal(signals[0].type, 'hello');
  await mesh.receive({type:'hello', from:'z'});
  await mesh.receive({type:'here', from:'z'});
  assert.equal(mesh.links.size, 1);
  assert.equal(mesh.send('not ready'), false);
  channel.readyState = 'open';
  assert.equal(mesh.send('hello'), true);
  assert.equal(mesh.send('x'.repeat(1001)), false);
  assert.deepEqual(messages, ['hello']);
  mesh.close();
  assert.equal(mesh.count, 0);
  assert.ok(pc.closed);
  assert.equal(signals.at(-1).type, 'bye');
});

test('ignore unrelated signaling and accept a directed offer', async () => {
  const pc = {setRemoteDescription(x) {this.remote = x;}, setLocalDescription() {}, close() {}};
  const mesh = new Mesh({postMessage() {}, close() {}}, () => {}, () => {}, () => pc);
  await mesh.receive({type:'offer', from:'!', to:'unrelated'});
  assert.equal(mesh.links.size, 0);
  await mesh.receive({type:'offer', from:'!', to:mesh.id, description:'sdp'});
  assert.equal(pc.remote, 'sdp');
  await mesh.receive({type:'bye', from:'!'});
  assert.equal(mesh.links.size, 0);
  mesh.close();
});
