import {Mesh} from './mesh.mjs';

const $ = selector => document.querySelector(selector);
let mesh;
function update(count) {
  $('#status').textContent = mesh ? mesh.id.slice(0, 8) + ' · Connected peers ' + count : 'Disconnected';
  $('#join').disabled = !!mesh;
  $('#leave').disabled = $('#rotate').disabled = !mesh;
  $('#send').disabled = !count;
}
function show(id, message) {
  const li = document.createElement('li');
  li.textContent = id.slice(0, 8) + ' · ' + message;
  const log = $('#log');
  log.append(li);
  if (log.children.length > 200) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function leave() {
  mesh?.close();
  mesh = null;
  update(0);
}
function join() {
  leave();
  mesh = new Mesh(new BroadcastChannel('apwem-local-v1'), show, update);
  update(0);
}
$('#join').onclick = $('#rotate').onclick = join;
$('#leave').onclick = leave;
window.addEventListener('pagehide', leave);
$('form').onsubmit = event => {
  event.preventDefault();
  const input = $('input');
  if (mesh?.send(input.value)) {
    show('You', input.value);
    input.value = '';
  }
};
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {
  $('#status').textContent = 'Offline cache unavailable';
});
