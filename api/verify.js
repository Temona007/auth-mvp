/**
 * DEVICEBOUND™ — Verification API
 * Validates device-bound signatures (ECDSA P-256)
 */
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ valid: false, message: 'Method not allowed' });
  }

  const token = req.query.token;
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ valid: false, message: 'Missing token' });
  }

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf-8'));
    const { payload, signature, publicKey } = decoded;

    if (!payload || !signature || !publicKey) {
      return res.status(400).json({ valid: false, message: 'Invalid token format' });
    }

    const nodeCrypto = await import('crypto');
    const webcrypto = nodeCrypto.default?.webcrypto ?? globalThis.crypto;

    const publicKeyObj = await webcrypto.subtle.importKey(
      'jwk',
      publicKey,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify']
    );

    const payloadStr = JSON.stringify(payload);
    const encoder = new TextEncoder();
    const data = encoder.encode(payloadStr);
    const signatureBuffer = base64ToArrayBuffer(signature);

    const valid = await webcrypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKeyObj,
      signatureBuffer,
      data
    );

    if (!valid) {
      return res.status(200).json({
        valid: false,
        message: 'Signature verification failed',
      });
    }

    return res.status(200).json({
      valid: true,
      agreementId: payload.agreementId,
      signedAt: payload.signedAt,
      deviceInfo: payload.deviceInfo,
    });
  } catch (err) {
    return res.status(200).json({
      valid: false,
      message: 'Invalid or malformed token',
    });
  }
}

function base64ToArrayBuffer(base64) {
  const binary = Buffer.from(base64, 'base64').toString('binary');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
