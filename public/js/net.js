// WebSocket client: room hosting/joining, relay messaging, RTT + server-clock sync, heartbeat and fast auto-reconnect.
// Optional WebRTC upgrade: once both phones are in the room, try a direct DataChannel (STUN only, no TURN).
// Snapshots go on an unreliable channel; events/scenes/pickups on a reliable one. If direct fails or drops,
// traffic falls back to the Virginia WebSocket instantly with no scene reset.
// Clock: every ping carries our send time; the server stamps its own clock (st) on the pong. offset = st + rtt/2 - local,
// taken from the lowest-RTT recent sample (NTP style), so Net.now() is the shared server clock on both phones.
const lnow = () => performance.timeOrigin + performance.now();
const STUN = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] };
const iceConfig = () => (typeof window !== 'undefined' && window.__NET_ICE) ? window.__NET_ICE : STUN;
const FAST = { s: 1, g: 1 }; // position snapshots: unordered, unreliable

export const Net = {
  ws: null, role: null, code: null, connected: false, peer: false, ping: 0, handlers: {}, outbox: [], wantCode: null, reconnectTimer: null, closedByUser: false, status: 'offline', lastMsg: 0,
  rtts: [], clock: [], offset: 0, synced: false, jitter: 0, retries: 0, reconnects: 0, sentBytes: 0, recvBytes: 0, sentMsgs: 0, recvMsgs: 0,
  // WebRTC: allowDirect can be turned off by tests. direct is true only when both data channels are open.
  allowDirect: true, direct: false, pc: null, dcFast: null, dcSafe: null, directRtts: [], directPing: 0, serverPing: 0, rtcTries: 0, rtcHint: null, iceBuf: [],
  url() { const p = location.protocol === 'https:' ? 'wss:' : 'ws:'; return p + '//' + location.host + '/ws'; },
  on(t, fn) { this.handlers[t] = fn; },
  emit(t, m) { const h = this.handlers[t]; if (h) h(m); },
  now() { return lnow() + this.offset; },
  stats() { const r = (this.direct ? this.directRtts : this.rtts).slice(-60); if (!r.length) return null; const s = [...r].sort((a, b) => a - b); const avg = r.reduce((a, b) => a + b, 0) / r.length; return { n: r.length, last: r[r.length - 1], min: s[0], avg: Math.round(avg), p50: s[Math.floor(s.length / 2)], p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], max: s[s.length - 1], jitter: Math.round(this.jitter), offset: Math.round(this.offset), path: this.direct ? 'direct' : 'server' }; },
  cid() { if (!this._cid) { try { this._cid = sessionStorage.getItem('always_cid'); } catch (e) {} if (!this._cid) { this._cid = Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('always_cid', this._cid); } catch (e) {} } } return this._cid; },
  pingNow() { this.sendCtl({ c: 'ping', t: lnow() }); if (this.direct) this.dpingNow(); },
  dpingNow() { this.dcSend(this.dcSafe, { c: 'dping', t: lnow() }); },
  connect(role, code) {
    this.role = role; this.wantCode = code; this.closedByUser = false; this.status = 'connecting';
    if (typeof window !== 'undefined' && window.__NET_ALLOW_DIRECT === false) this.allowDirect = false;
    try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) {}
    const ws = new WebSocket(this.url()); this.ws = ws;
    ws.onopen = () => {
      this.connected = true; this.lastMsg = performance.now();
      ws.send(JSON.stringify(role === 'host' ? { c: 'host', code: this.wantCode, cid: this.cid() } : { c: 'join', code: this.wantCode, cid: this.cid() }));
      // quick burst of pings to sync the clock, then a 1 s heartbeat (also detects dead WiFi: no reply for 5 s => reconnect)
      clearInterval(this.pingTimer); for (let i = 0; i < 5; i++) setTimeout(() => this.pingNow(), 60 + i * 150);
      this.pingTimer = setInterval(() => { if (performance.now() - this.lastMsg > 5000 && this.ws === ws) { try { ws.close(); } catch (e) {} return; } this.pingNow(); }, 1000);
    };
    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      this.lastMsg = performance.now(); this.recvMsgs++; this.recvBytes += ev.data.length;
      if (m.c) {
        if (m.c === 'signal') { this.onSignal(m); return; }
        if (m.c === 'pong') { const t1 = lnow(), rtt = t1 - m.t; this.serverPing = Math.round(rtt); if (!this.direct) this.ping = this.serverPing; if (this.rtts.length) this.jitter += (Math.abs(rtt - this.rtts[this.rtts.length - 1]) - this.jitter) / 8; this.rtts.push(Math.round(rtt)); if (this.rtts.length > 300) this.rtts.shift();
          if (m.st) { this.clock.push({ rtt, off: m.st + rtt / 2 - t1 }); if (this.clock.length > 16) this.clock.shift(); const best = this.clock.reduce((a, b) => b.rtt < a.rtt ? b : a); this.offset = this.synced ? this.offset + (best.off - this.offset) * 0.3 : best.off; this.synced = true; }
          return; }
        if (m.c === 'hosted') { this.code = m.code; this.wantCode = m.code; this.status = 'room'; this.peer = !!m.guest; try { localStorage.setItem('sbs_room', m.code); } catch (e) {} }
        if (m.c === 'joined') { this.code = m.code; this.status = 'room'; this.peer = true; }
        if (m.c === 'guest') this.peer = true;
        if (m.c === 'guestleft' || m.c === 'hostleft') { this.peer = false; this.hangRtc('peer-left'); }
        if (m.c === 'hostback') this.peer = true;
        if (m.c === 'error') {
          // already in a room and the host is mid-reconnect: "not open" is temporary. Keep trying; never dump the phone to the join screen.
          if (this.code && /not open/i.test(m.msg || '')) { this.status = 'reconnecting'; try { ws.close(); } catch (e) {} return; }
          this.status = 'error'; this.error = m.msg; this.closedByUser = true;
        }
        if (this.peer && (m.c === 'hosted' || m.c === 'joined' || m.c === 'guest' || m.c === 'hostback')) { this.retries = 0; this.flush(); this.kickRtc(); }
        this.emit(m.c, m); return;
      }
      this.emit(m.t, m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.connected = false; if (!this.direct) this.peer = false; clearInterval(this.pingTimer);
      if (!this.closedByUser) { this.status = 'reconnecting'; this.reconnects++; this.emit('disconnected', {}); clearTimeout(this.reconnectTimer); const wait = Math.min(3000, 300 * Math.pow(2, this.retries++)); this.reconnectTimer = setTimeout(() => this.connect(this.role, this.wantCode || this.code), wait); }
    };
    ws.onerror = () => {};
  },
  leave() { this.closedByUser = true; this.status = 'offline'; this.role = null; this.peer = false; this.outbox = []; clearInterval(this.pingTimer); this.hangRtc('leave'); try { this.ws && this.ws.close(); } catch (e) {} this.ws = null; },
  sendCtl(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  raw(s) { this.ws.send(s); this.sentMsgs++; this.sentBytes += s.length; },
  dcSend(ch, o) { if (!ch || ch.readyState !== 'open') return false; try { const s = typeof o === 'string' ? o : JSON.stringify(o); ch.send(s); this.sentMsgs++; this.sentBytes += s.length; return true; } catch (e) { return false; } },
  // send(o): fire-and-forget state. send(o, true): must arrive (pickups, keepsakes, choices): queued while offline and flushed on reconnect.
  send(o, reliable) {
    const s = JSON.stringify(o);
    if (this.direct) {
      const ch = (reliable || !FAST[o.t]) ? this.dcSafe : this.dcFast;
      if (this.dcSend(ch, s)) return;
      this.dropDirect('send');
    }
    if (this.ws && this.ws.readyState === 1 && this.peer) this.raw(s);
    else if (reliable && this.role) { this.outbox.push(s); if (this.outbox.length > 100) this.outbox.shift(); }
  },
  flush() { if (!(this.ws && this.ws.readyState === 1)) return; const q = this.outbox; this.outbox = []; for (const s of q) this.raw(s); },
  ingest(raw) {
    let m; try { m = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { return; }
    this.recvMsgs++; this.recvBytes += (typeof raw === 'string' ? raw.length : 0);
    if (m.c === 'dping') { this.dcSend(this.dcSafe, { c: 'dpong', t: m.t }); return; }
    if (m.c === 'dpong') {
      const rtt = lnow() - m.t; this.directPing = Math.round(rtt); if (this.direct) this.ping = this.directPing;
      if (this.directRtts.length) this.jitter += (Math.abs(rtt - this.directRtts[this.directRtts.length - 1]) - this.jitter) / 8;
      this.directRtts.push(Math.round(rtt)); if (this.directRtts.length > 300) this.directRtts.shift();
      return;
    }
    if (m.c) return;
    this.emit(m.t, m);
  },

  // -------- WebRTC (STUN only; host offers, guest answers) --------
  canRtc() { return this.allowDirect && this.peer && typeof RTCPeerConnection === 'function'; },
  kickRtc() {
    if (!this.canRtc() || this.direct || this.pc) return;
    clearTimeout(this._rtcKick);
    this._rtcKick = setTimeout(() => { if (!this.direct && !this.pc) this.startRtc(); }, 250);
  },
  startRtc() {
    if (!this.canRtc() || this.pc) return;
    const gen = this._rtcGen = (this._rtcGen || 0) + 1;
    let pc;
    try { pc = new RTCPeerConnection(iceConfig()); } catch (e) { this.failRtc('no-pc'); return; }
    this.pc = pc; this.iceBuf = []; this.rtcHint = this.rtcHint || 'trying';
    pc.onicecandidate = (ev) => {
      if (this._rtcGen !== gen) return;
      const c = ev.candidate;
      this.sendCtl({ c: 'signal', ice: c && c.candidate ? { candidate: c.candidate, sdpMid: c.sdpMid, sdpMLineIndex: c.sdpMLineIndex } : null });
    };
    pc.onconnectionstatechange = () => {
      if (this._rtcGen !== gen) return;
      const st = pc.connectionState;
      if (st === 'failed') this.dropDirect('ice-failed');
      else if (st === 'disconnected') { clearTimeout(this._iceWait); this._iceWait = setTimeout(() => { if (!this.direct || (this.pc && this.pc.connectionState !== 'connected')) this.dropDirect('ice-disconnected'); }, 1500); }
      else if (st === 'connected' || st === 'completed') clearTimeout(this._iceWait);
    };
    pc.ondatachannel = (ev) => { if (this._rtcGen !== gen) return; this.bindChan(ev.channel); };
    if (this.role !== 'guest') {
      this.bindChan(pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
      this.bindChan(pc.createDataChannel('safe', { ordered: true }));
      pc.createOffer().then((off) => pc.setLocalDescription(off)).then(() => {
        if (this._rtcGen === gen && pc.localDescription) this.sendCtl({ c: 'signal', sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      }).catch(() => this.failRtc('offer'));
    }
    clearTimeout(this._rtcGiveup);
    this._rtcGiveup = setTimeout(() => { if (this._rtcGen === gen && !this.direct) this.failRtc('timeout'); }, 8000);
  },
  bindChan(ch) {
    if (!ch) return;
    if (ch.label === 'fast') this.dcFast = ch; else this.dcSafe = ch;
    ch.binaryType = 'arraybuffer';
    ch.onmessage = (ev) => this.ingest(ev.data);
    ch.onopen = () => this.maybeDirect();
    ch.onclose = () => { if (this.direct && (ch === this.dcFast || ch === this.dcSafe)) this.dropDirect('channel-close'); };
    ch.onerror = () => { if (this.direct) this.dropDirect('channel-error'); };
    this.maybeDirect();
  },
  maybeDirect() {
    if (this.direct) return;
    if (!this.dcFast || this.dcFast.readyState !== 'open') return;
    if (!this.dcSafe || this.dcSafe.readyState !== 'open') return;
    this.direct = true; this.rtcHint = null; this.rtcTries = 0; this.directRtts = []; clearTimeout(this._rtcGiveup);
    this.dpingNow(); setTimeout(() => this.dpingNow(), 80); setTimeout(() => this.dpingNow(), 200);
    this.emit('direct', { ping: this.directPing });
  },
  async onSignal(m) {
    if (!this.allowDirect || typeof RTCPeerConnection !== 'function') return;
    if (!this.pc && m.sdp && m.sdp.type === 'offer') this.startRtc();
    const pc = this.pc; if (!pc) return;
    try {
      if (m.sdp) {
        await pc.setRemoteDescription(new RTCSessionDescription(m.sdp));
        if (m.sdp.type === 'offer') {
          const ans = await pc.createAnswer();
          await pc.setLocalDescription(ans);
          this.sendCtl({ c: 'signal', sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
        }
        const queued = this.iceBuf; this.iceBuf = [];
        for (const ice of queued) try { await pc.addIceCandidate(new RTCIceCandidate(ice)); } catch (e) {}
      }
      if (m.ice) {
        if (!pc.remoteDescription) this.iceBuf.push(m.ice);
        else try { await pc.addIceCandidate(new RTCIceCandidate(m.ice)); } catch (e) {}
      }
    } catch (e) { this.failRtc('signal'); }
  },
  hangRtc(why) {
    clearTimeout(this._rtcGiveup); clearTimeout(this._iceWait); clearTimeout(this._rtcKick);
    const was = this.direct;
    this.direct = false; this._rtcGen = (this._rtcGen || 0) + 1;
    try { this.dcFast && this.dcFast.close(); } catch (e) {}
    try { this.dcSafe && this.dcSafe.close(); } catch (e) {}
    try { this.pc && this.pc.close(); } catch (e) {}
    this.pc = this.dcFast = this.dcSafe = null; this.iceBuf = [];
    if (this.serverPing) this.ping = this.serverPing;
    if (was) this.emit('directoff', { reason: why || 'hang' });
  },
  failRtc(why) {
    this.hangRtc(why);
    this.rtcTries = (this.rtcTries || 0) + 1;
    if (this.rtcTries >= 3) { this.rtcHint = 'failed'; this.emit('directfail', { reason: why }); return; }
    this.rtcHint = 'retry';
    clearTimeout(this._rtcRetry);
    this._rtcRetry = setTimeout(() => { if (this.peer && !this.direct) this.startRtc(); }, 8000);
  },
  dropDirect(why) {
    if (!this.direct && !this.pc) return;
    this.hangRtc(why);
    // try to come back later if both are still in the room
    if (this.peer && this.allowDirect && why !== 'leave' && why !== 'peer-left' && why !== 'test') {
      this.rtcTries = (this.rtcTries || 0) + 1;
      if (this.rtcTries < 3) { this.rtcHint = 'retry'; clearTimeout(this._rtcRetry); this._rtcRetry = setTimeout(() => { if (this.peer && !this.direct) this.startRtc(); }, 4000); }
      else { this.rtcHint = 'failed'; this.emit('directfail', { reason: why }); }
    }
  },
  // tests: close the direct path only; the room and the WebSocket stay up
  forceServer() { this.dropDirect('test'); this.allowDirect = false; },

  get online() { return this.role !== null; },
  get isHost() { return this.role !== 'guest'; },
};
