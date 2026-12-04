// WebSocket client: room hosting/joining, relay messaging, ping and auto-reconnect.
export const Net = {
  ws: null, role: null, code: null, connected: false, peer: false, ping: 0, handlers: {}, outbox: [], wantCode: null, reconnectTimer: null, closedByUser: false, status: 'offline', lastMsg: 0,
  url() { const p = location.protocol === 'https:' ? 'wss:' : 'ws:'; return p + '//' + location.host + '/ws'; },
  on(t, fn) { this.handlers[t] = fn; },
  emit(t, m) { const h = this.handlers[t]; if (h) h(m); },
  connect(role, code) {
    this.role = role; this.wantCode = code; this.closedByUser = false; this.status = 'connecting';
    try { this.ws && this.ws.close(); } catch (e) {}
    const ws = new WebSocket(this.url()); this.ws = ws;
    ws.onopen = () => {
      this.connected = true;
      ws.send(JSON.stringify(role === 'host' ? { c: 'host', code: this.wantCode } : { c: 'join', code: this.wantCode }));
      clearInterval(this.pingTimer); this.pingTimer = setInterval(() => this.sendCtl({ c: 'ping', t: performance.now() }), 2000);
    };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      this.lastMsg = performance.now();
      if (m.c) {
        if (m.c === 'pong') { this.ping = Math.round(performance.now() - m.t); return; }
        if (m.c === 'hosted') { this.code = m.code; this.wantCode = m.code; this.status = 'room'; this.peer = !!m.guest; try { localStorage.setItem('sbs_room', m.code); } catch (e) {} }
        if (m.c === 'joined') { this.code = m.code; this.status = 'room'; this.peer = true; }
        if (m.c === 'guest') this.peer = true;
        if (m.c === 'guestleft' || m.c === 'hostleft') this.peer = false;
        if (m.c === 'hostback') this.peer = true;
        if (m.c === 'error') { this.status = 'error'; this.error = m.msg; this.closedByUser = true; }
        this.emit(m.c, m); return;
      }
      this.emit(m.t, m);
    };
    ws.onclose = () => {
      this.connected = false; this.peer = false; clearInterval(this.pingTimer);
      if (!this.closedByUser) { this.status = 'reconnecting'; this.emit('disconnected', {}); clearTimeout(this.reconnectTimer); this.reconnectTimer = setTimeout(() => this.connect(this.role, this.wantCode || this.code), 1500); }
    };
    ws.onerror = () => {};
  },
  leave() { this.closedByUser = true; this.status = 'offline'; this.role = null; this.peer = false; clearInterval(this.pingTimer); try { this.ws && this.ws.close(); } catch (e) {} this.ws = null; },
  sendCtl(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  send(o) { if (this.ws && this.ws.readyState === 1 && this.peer) this.ws.send(JSON.stringify(o)); },
  get online() { return this.role !== null; },
  get isHost() { return this.role !== 'guest'; },
};
