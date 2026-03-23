/**
 * Local dev server — serves static files + /api/verify
 * Use "vercel dev" for production-like testing, or deploy to Vercel
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res) {
  let file = req.url === '/' ? '/index.html' : req.url;
  file = path.join(ROOT, file.split('?')[0]);
  if (!path.resolve(file).startsWith(path.resolve(ROOT))) {
    res.writeHead(403);
    res.end();
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(file);
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.end(data);
  });
}

async function handleVerify(token) {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf-8'));
    const { payload, signature, publicKey } = decoded;
    if (!payload || !signature || !publicKey) {
      return { valid: false, message: 'Invalid token format' };
    }
    const webcrypto = crypto.webcrypto;
    const publicKeyObj = await webcrypto.subtle.importKey(
      'jwk',
      publicKey,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );
    const payloadStr = JSON.stringify(payload);
    const data = new TextEncoder().encode(payloadStr);
    const binary = Buffer.from(signature, 'base64');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary[i];
    const valid = await webcrypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKeyObj,
      bytes.buffer,
      data
    );
    if (!valid) return { valid: false, message: 'Signature verification failed' };
    return {
      valid: true,
      agreementId: payload.agreementId,
      signedAt: payload.signedAt,
      deviceInfo: payload.deviceInfo,
    };
  } catch {
    return { valid: false, message: 'Invalid or malformed token' };
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname === '/api/verify' && req.method === 'GET') {
    const token = url.searchParams.get('token');
    if (!token) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ valid: false, message: 'Missing token' }));
      return;
    }
    const result = await handleVerify(token);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(result));
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`DEVICEBOUND™ dev server: http://localhost:${PORT}`);
});
