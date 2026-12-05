// WebSocket client: room hosting/joining, relay messaging, RTT + server-clock sync, heartbeat and fast auto-reconnect.
// Clock: every ping carries our send time; the server stamps its own clock (st) on the pong. offset = st + rtt/2 - local,
// taken from the lowest-RTT recent sample (NTP style), so Net.now() is the shared server clock on both phones.
const lnow = () => performance.timeOrigin + performance.now();
export const Net = {
  ws: null, role: null, code: null, connected: false, peer: false, ping: 0, handlers: {}, outbox: [], wantCode: null, reconnectTimer: null, closedByUser: false, status: 'offline', lastMsg: 0,
  rtts: [], clock: [], offset: 0, synced: false, jitter: 0, retries: 0, reconnects: 0, sentBytes: 0, recvBytes: 0, sentMsgs: 0, recvMsgs: 0,
  url() { const p = location.protocol === 'https:' ? 'wss:' : 'ws:'; return p + '//' + location.host + '/ws'; },
  on(t, fn) { this.handlers[t] = fn; },
  emit(t, m) { const h = this.handlers[t]; if (h) h(m); },
  now() { return lnow() + this.offset; },
  stats() { const r = this.rtts.slice(-60); if (!r.length) return null; const s = [...r].sort((a, b) => a - b); const avg = r.reduce((a, b) => a + b, 0) / r.length; return { n: r.length, last: r[r.length - 1], min: s[0], avg: Math.round(avg), p50: s[Math.floor(s.length / 2)], p95: s[Math.min(s.length - 1, Math.floor(s.length * 0.95))], max: s[s.length - 1], jitter: Math.round(this.jitter), offset: Math.round(this.offset) }; },
  cid() { if (!this._cid) { try { this._cid = sessionStorage.getItem('always_cid'); } catch (e) {} if (!this._cid) { this._cid = Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('always_cid', this._cid); } catch (e) {} } } return this._cid; },
  pingNow() { this.sendCtl({ c: 'ping', t: lnow() }); },
  connect(role, code) {
    this.role = role; this.wantCode = code; this.closedByUser = false; this.status = 'connecting';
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
        if (m.c === 'pong') { const t1 = lnow(), rtt = t1 - m.t; this.ping = Math.round(rtt); if (this.rtts.length) this.jitter += (Math.abs(rtt - this.rtts[this.rtts.length - 1]) - this.jitter) / 8; this.rtts.push(Math.round(rtt)); if (this.rtts.length > 300) this.rtts.shift();
          if (m.st) { this.clock.push({ rtt, off: m.st + rtt / 2 - t1 }); if (this.clock.length > 16) this.clock.shift(); const best = this.clock.reduce((a, b) => b.rtt < a.rtt ? b : a); this.offset = this.synced ? this.offset + (best.off - this.offset) * 0.3 : best.off; this.synced = true; }
          return; }
        if (m.c === 'hosted') { this.code = m.code; this.wantCode = m.code; this.status = 'room'; this.peer = !!m.guest; try { localStorage.setItem('sbs_room', m.code); } catch (e) {} }
        if (m.c === 'joined') { this.code = m.code; this.status = 'room'; this.peer = true; }
        if (m.c === 'guest') this.peer = true;
        if (m.c === 'guestleft' || m.c === 'hostleft') this.peer = false;
        if (m.c === 'hostback') this.peer = true;
        if (m.c === 'error') {
          // already in a room and the host is mid-reconnect: "not open" is temporary. Keep trying; never dump the phone to the join screen.
          if (this.code && /not open/i.test(m.msg || '')) { this.status = 'reconnecting'; try { ws.close(); } catch (e) {} return; }
          this.status = 'error'; this.error = m.msg; this.closedByUser = true;
        }
        if (this.peer && (m.c === 'hosted' || m.c === 'joined' || m.c === 'guest' || m.c === 'hostback')) { this.retries = 0; this.flush(); }
        this.emit(m.c, m); return;
      }
      this.emit(m.t, m);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.connected = false; this.peer = false; clearInterval(this.pingTimer);
      if (!this.closedByUser) { this.status = 'reconnecting'; this.reconnects++; this.emit('disconnected', {}); clearTimeout(this.reconnectTimer); const wait = Math.min(3000, 300 * Math.pow(2, this.retries++)); this.reconnectTimer = setTimeout(() => this.connect(this.role, this.wantCode || this.code), wait); }
    };
    ws.onerror = () => {};
  },
  leave() { this.closedByUser = true; this.status = 'offline'; this.role = null; this.peer = false; this.outbox = []; clearInterval(this.pingTimer); try { this.ws && this.ws.close(); } catch (e) {} this.ws = null; },
  sendCtl(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  raw(s) { this.ws.send(s); this.sentMsgs++; this.sentBytes += s.length; },
  // send(o): fire-and-forget state. send(o, true): must arrive (pickups, keepsakes, choices): queued while offline and flushed on reconnect.
  send(o, reliable) { if (this.ws && this.ws.readyState === 1 && this.peer) this.raw(JSON.stringify(o)); else if (reliable && this.role) { this.outbox.push(JSON.stringify(o)); if (this.outbox.length > 100) this.outbox.shift(); } },
  flush() { if (!(this.ws && this.ws.readyState === 1)) return; const q = this.outbox; this.outbox = []; for (const s of q) this.raw(s); },
  get online() { return this.role !== null; },
  get isHost() { return this.role !== 'guest'; },
};
