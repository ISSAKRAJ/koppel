export const ALGORITHM_ECDH = { name: "ECDH", namedCurve: "P-256" };
export const ALGORITHM_AES = { name: "AES-GCM", length: 256 };

/**
 * Generates an ECDH key pair for key agreement.
 */
export async function generateECDHKeyPair(): Promise<CryptoKeyPair> {
  return await window.crypto.subtle.generateKey(
    ALGORITHM_ECDH,
    true,
    ["deriveKey", "deriveBits"]
  );
}

/**
 * Exports a public key to JWK (JSON Web Key) format for sharing via PeerJS
 */
export async function exportPublicKey(key: CryptoKey): Promise<JsonWebKey> {
  return await window.crypto.subtle.exportKey("jwk", key);
}

/**
 * Imports a public key in JWK format received from PeerJS
 */
export async function importPublicKey(jwk: JsonWebKey): Promise<CryptoKey> {
  return await window.crypto.subtle.importKey(
    "jwk",
    jwk,
    ALGORITHM_ECDH,
    true,
    []
  );
}

/**
 * Derives a shared AES-GCM symmetric key using our private key and their public key
 */
export async function deriveSharedKey(
  ourPrivateKey: CryptoKey,
  theirPublicKey: CryptoKey
): Promise<CryptoKey> {
  return await window.crypto.subtle.deriveKey(
    {
      name: "ECDH",
      public: theirPublicKey,
    },
    ourPrivateKey,
    ALGORITHM_AES,
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts a string payload with the AES-GCM shared key.
 * Returns { iv: number[], ciphertext: ArrayBuffer }
 */
export async function encryptMessage(
  sharedKey: CryptoKey,
  plaintext: string
): Promise<{ iv: number[]; ciphertext: ArrayBuffer }> {
  const enc = new TextEncoder();
  const encodedData = enc.encode(plaintext);
  
  // Create a 96-bit (12 byte) random IV for AES-GCM
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const cipherBuffer = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    sharedKey,
    encodedData
  );

  return {
    iv: Array.from(iv), // convert to standard array so it can be JSON structured easily across PeerJS
    ciphertext: cipherBuffer,
  };
}

/**
 * Decrypts an encrypted payload with the AES-GCM shared key.
 */
export async function decryptMessage(
  sharedKey: CryptoKey,
  iv: number[],
  ciphertext: ArrayBuffer
): Promise<string> {
  const dec = new TextDecoder();
  const ivArray = new Uint8Array(iv);
  
  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: ivArray,
    },
    sharedKey,
    ciphertext
  );

  return dec.decode(decryptedBuffer);
}
