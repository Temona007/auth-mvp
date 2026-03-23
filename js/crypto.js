/**
 * DEVICEBOUND™ — Device-Bound Cryptographic Signing
 * Uses Web Crypto API (ECDSA) - keys never leave the device
 */
const CRYPTO_STORAGE_KEY = 'devicebound_keypair';

async function getOrCreateKeyPair() {
  const stored = localStorage.getItem(CRYPTO_STORAGE_KEY);
  if (stored) {
    const { privateKeyJwk, publicKeyJwk } = JSON.parse(stored);
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      privateKeyJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign']
    );
    return { privateKey, publicKeyJwk };
  }

  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify']
  );

  const privateKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
  const publicKeyJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);

  localStorage.setItem(
    CRYPTO_STORAGE_KEY,
    JSON.stringify({ privateKeyJwk, publicKeyJwk })
  );

  return { privateKey: keyPair.privateKey, publicKeyJwk };
}

function getDeviceMetadata() {
  return {
    userAgent: navigator.userAgent.slice(0, 80),
    platform: navigator.platform || 'unknown',
    language: navigator.language,
    timestamp: new Date().toISOString(),
  };
}

async function signAgreement(agreementId) {
  const { privateKey, publicKeyJwk } = await getOrCreateKeyPair();
  const deviceMeta = getDeviceMetadata();

  const payload = {
    agreementId,
    signedAt: deviceMeta.timestamp,
    deviceInfo: {
      platform: deviceMeta.platform,
      language: deviceMeta.language,
    },
  };

  const payloadStr = JSON.stringify(payload);
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadStr);

  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    data
  );

  const token = {
    payload,
    signature: arrayBufferToBase64(signature),
    publicKey: publicKeyJwk,
  };

  return btoa(JSON.stringify(token));
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
