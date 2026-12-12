// BroadcastChannel carries signaling only. Each pair elects one offerer.
export class Mesh {
  constructor(signal, onMessage, onChange, connect = () => new RTCPeerConnection({iceServers: []})) {
    this.id = crypto.randomUUID();
    this.signal = signal;
    this.connect = connect;
    this.onMessage = onMessage;
    this.onChange = onChange;
    this.links = new Map();
    signal.onmessage = ({data}) => this.receive(data).catch(() => this.drop(data?.from));
    this.post('hello');
  }

  post(type, to, description) {
    this.signal?.postMessage({from: this.id, to, type, description});
  }

  get count() {
    return [...this.links.values()].filter(link => link.channel?.readyState === 'open').length;
  }

  drop(id) {
    const link = this.links.get(id);
    if (!link) return;
    this.links.delete(id);
    link.pc.close();
    this.onChange(this.count);
  }

  async receive(packet) {
    if (!this.signal || !packet || typeof packet.from !== 'string') return;
    const {type, from, to, description} = packet;
    if (from === this.id || (to && to !== this.id)) return;
    if (type === 'bye') return this.drop(from);
    if (type === 'hello') this.post('here', from);
    if (type === 'answer') {
      const link = this.links.get(from);
      if (link?.pc.signalingState === 'have-local-offer') await link.pc.setRemoteDescription(description);
      return;
    }
    const offerer = this.id < from;
    if (offerer ? !['here', 'hello'].includes(type) : type !== 'offer') return;
    if (this.links.has(from)) return;
    const pc = this.connect();
    const link = {pc};
    this.links.set(from, link);
    const current = () => this.links.get(from) === link;
    const attach = channel => {
      link.channel = channel;
      channel.onopen = () => this.onChange(this.count);
      channel.onclose = () => { if (current()) this.drop(from); };
      channel.onmessage = ({data}) => {
        if (current() && typeof data === 'string' && data.length <= 1000) this.onMessage(from, data);
      };
    };
    pc.onconnectionstatechange = () => {
      if (current() && pc.connectionState === 'failed') this.drop(from);
    };
    // Send one complete description after the last ICE candidate.
    pc.onicecandidate = event => {
      if (current() && !event.candidate) this.post(offerer ? 'offer' : 'answer', from, pc.localDescription.toJSON());
    };
    if (offerer) attach(pc.createDataChannel('chat'));
    else {
      pc.ondatachannel = event => attach(event.channel);
      await pc.setRemoteDescription(description);
    }
    if (current()) await pc.setLocalDescription();
  }

  send(message) {
    if (!message.trim() || message.length > 1000) return false;
    let sent = false;
    for (const {channel} of this.links.values()) {
      if (channel?.readyState === 'open') {
        channel.send(message);
        sent = true;
      }
    }
    return sent;
  }

  close() {
    this.post('bye');
    this.signal?.close();
    this.signal = null;
    for (const id of this.links.keys()) this.drop(id);
  }
}
