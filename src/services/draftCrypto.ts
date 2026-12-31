import 'react-native-get-random-values';
import * as Keychain from 'react-native-keychain';
import {xchacha20poly1305} from '@noble/ciphers/chacha.js';
import {randomBytes, utf8ToBytes} from '@noble/ciphers/utils.js';
import {hmac} from '@noble/hashes/hmac.js';
import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex, hexToBytes} from '@noble/hashes/utils.js';

import {APP_ENV} from '../config/environment';

// Authenticated encryption for saved candidate drafts.
//
// - The 256-bit key is generated on the device and kept only in the platform
//   secure store (Keychain on iOS, Keystore-backed storage on Android). It is
//   never hardcoded and never written to AsyncStorage.
// - Each draft uses XChaCha20-Poly1305 with a fresh random 192-bit nonce.
// - The associated data binds every ciphertext to its environment, owner,
//   profile scope and save time. A ciphertext copied to another account, or
//   to another environment, fails to decrypt.
// - Owner labels are keyed HMACs of the account id, so storage keys do not
//   contain phone numbers or account ids.

const KEY_BYTES = 32;
const KEY_HEX_PATTERN = /^[0-9a-f]{64}$/;
const DRAFT_KEY_ACCOUNT = 'draftKey';
const ACCESSIBILITY = Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY;

export const draftKeyServiceName = (): string =>
  `thematchers.${APP_ENV}.draftKey`;

let keyPromise: Promise<Uint8Array> | null = null;

const loadOrCreateDraftKey = async (): Promise<Uint8Array> => {
  const service = draftKeyServiceName();
  const entry = await Keychain.getGenericPassword({service});

  if (entry && KEY_HEX_PATTERN.test(entry.password)) {
    return hexToBytes(entry.password);
  }

  const key = randomBytes(KEY_BYTES);
  const stored = await Keychain.setGenericPassword(
    DRAFT_KEY_ACCOUNT,
    bytesToHex(key),
    {service, accessible: ACCESSIBILITY},
  );

  if (!stored) {
    // No key, no encrypted drafts. Nothing is saved in plaintext instead.
    throw new Error('secure_storage_unavailable');
  }

  return key;
};

export const getDraftKey = (): Promise<Uint8Array> => {
  if (!keyPromise) {
    keyPromise = loadOrCreateDraftKey().catch(error => {
      keyPromise = null;
      throw error;
    });
  }

  return keyPromise;
};

// Stable per account on this device, and not reversible without the key.
export const draftOwnerLabel = async (userId: string): Promise<string> => {
  const key = await getDraftKey();

  return bytesToHex(hmac(sha256, key, utf8ToBytes(`owner|${userId}`))).slice(0, 32);
};

export const buildDraftAssociatedData = (
  ownerLabel: string,
  scope: string,
  savedAt: number,
) =>
  utf8ToBytes(
    ['thematchers', APP_ENV, 'wizard-draft', 'v1', ownerLabel, scope, String(savedAt)].join('|'),
  );

// The app's JavaScript engine has no TextDecoder, which the cipher library's
// own decoder needs. Throws on bytes that are not UTF-8.
const bytesToText = (bytes: Uint8Array) =>
  decodeURIComponent(bytesToHex(bytes).replace(/../g, '%$&'));

export type DraftCiphertext = {n: string; c: string};

export const encryptDraftPayload = async (
  plaintext: string,
  associatedData: Uint8Array,
): Promise<DraftCiphertext> => {
  const key = await getDraftKey();
  const nonce = randomBytes(24);
  const sealed = xchacha20poly1305(key, nonce, associatedData).encrypt(
    utf8ToBytes(plaintext),
  );

  return {n: bytesToHex(nonce), c: bytesToHex(sealed)};
};

// Returns null when the data was altered, copied from another account or
// environment, or is not valid. Callers treat null as "no draft".
export const decryptDraftPayload = async (
  ciphertext: DraftCiphertext,
  associatedData: Uint8Array,
): Promise<string | null> => {
  try {
    const key = await getDraftKey();
    const opened = xchacha20poly1305(
      key,
      hexToBytes(ciphertext.n),
      associatedData,
    ).decrypt(hexToBytes(ciphertext.c));

    return bytesToText(opened);
  } catch {
    return null;
  }
};

// Test hook: forgets the in-memory key handle, as a fresh app start would.
export const resetDraftKeyCache = () => {
  keyPromise = null;
};
