export interface EncryptedPayload {
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 150000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptText(plaintext: string, passphrase: string): Promise<EncryptedPayload> {
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Passphrase must be at least 4 characters.');
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(plaintext);

  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    encoded
  );

  return {
    saltBase64: toBase64(salt),
    ivBase64: toBase64(iv),
    ciphertextBase64: toBase64(new Uint8Array(encryptedBuffer)),
  };
}

export async function decryptText(payload: EncryptedPayload, passphrase: string): Promise<string> {
  if (!passphrase) {
    throw new Error('Passphrase is required to decrypt.');
  }
  const salt = fromBase64(payload.saltBase64);
  const iv = fromBase64(payload.ivBase64);
  const ciphertext = fromBase64(payload.ciphertextBase64);
  const key = await deriveAesKey(passphrase, salt);

  try {
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource
    );
    return new TextDecoder().decode(decryptedBuffer);
  } catch {
    throw new Error('Incorrect passphrase or corrupted encrypted payload.');
  }
}

export interface PortableBackupBundle {
  format: 'VOYEXA_ENCRYPTED_BACKUP_V1';
  exportedAt: string;
  payload: EncryptedPayload;
}

export async function createEncryptedBackupBundle(
  data: unknown,
  passphrase: string
): Promise<PortableBackupBundle> {
  const json = JSON.stringify(data);
  const payload = await encryptText(json, passphrase);
  return {
    format: 'VOYEXA_ENCRYPTED_BACKUP_V1',
    exportedAt: new Date().toISOString(),
    payload,
  };
}

export async function restoreEncryptedBackupBundle<T>(
  bundleText: string,
  passphrase: string
): Promise<T> {
  const parsed = JSON.parse(bundleText) as Partial<PortableBackupBundle>;
  if (parsed.format !== 'VOYEXA_ENCRYPTED_BACKUP_V1' || !parsed.payload) {
    throw new Error('File is not a valid VOYEXA encrypted backup bundle.');
  }
  const decryptedJson = await decryptText(parsed.payload, passphrase);
  return JSON.parse(decryptedJson) as T;
}
