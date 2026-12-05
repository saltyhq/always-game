// Minimal STUN Binding server for lab tests. Real phones use public STUN (this is not shipped to the client).
import dgram from 'dgram';

export function startStun(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const sock = dgram.createSocket('udp4');
    sock.on('error', reject);
    sock.on('message', (msg, rinfo) => {
      if (!msg || msg.length < 20) return;
      const type = msg.readUInt16BE(0);
      if (type !== 0x0001) return; // Binding Request
      const magic = 0x2112A442;
      const parts = (rinfo.address || '127.0.0.1').split('.').map(Number);
      if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return;
      const xorPort = rinfo.port ^ (magic >>> 16);
      const xorIp = [parts[0] ^ (magic >>> 24), parts[1] ^ ((magic >>> 16) & 0xff), parts[2] ^ ((magic >>> 8) & 0xff), parts[3] ^ (magic & 0xff)];
      // XOR-MAPPED-ADDRESS
      const attr = Buffer.alloc(12);
      attr.writeUInt16BE(0x0020, 0); attr.writeUInt16BE(8, 2);
      attr.writeUInt8(0x00, 4); attr.writeUInt8(0x01, 5);
      attr.writeUInt16BE(xorPort, 6);
      attr[8] = xorIp[0]; attr[9] = xorIp[1]; attr[10] = xorIp[2]; attr[11] = xorIp[3];
      const res = Buffer.alloc(20 + 12);
      res.writeUInt16BE(0x0101, 0); // Binding Success
      res.writeUInt16BE(12, 2);
      msg.copy(res, 4, 4, 20); // magic cookie + tx id
      attr.copy(res, 20);
      try { sock.send(res, rinfo.port, rinfo.address); } catch (e) {}
    });
    sock.bind(0, host, () => resolve({ port: sock.address().port, url: 'stun:' + host + ':' + sock.address().port, close: () => { try { sock.close(); } catch (e) {} } }));
  });
}
