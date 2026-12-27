import type { Machine } from './domain';
import { packModel, unpackModel } from './modelBytes';
import { MAX_MODEL_BYTES } from './storage';

const VERSION = '#m1';
export const INVALID_LINK = 'El enlace está incompleto o no es válido.';

export function isModelHash(hash: string) {
  return hash.startsWith('#m');
}

// Bound the output while reading it, even for very small compressed inputs.
// The zlib wrapper of "deflate" also checks integrity before a model is opened.
async function transform(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > MAX_MODEL_BYTES) {
      await reader.cancel();
      throw new Error('El modelo supera el límite de 1 MiB.');
    }
    chunks.push(value);
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}

function base64url(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

export async function createModelLink(machine: Machine, origin = window.location.origin) {
  const url = new URL(import.meta.env.BASE_URL, origin);
  const bytes = await transform(packModel(machine), new CompressionStream('deflate'));
  url.hash = VERSION + base64url(bytes);
  return url.href;
}

export async function readModelLink(link: string): Promise<Machine> {
  try {
    const { hash, protocol } = new URL(link);
    if (!['http:', 'https:'].includes(protocol) || !hash.startsWith(VERSION)) throw new Error();
    const encoded = hash.slice(VERSION.length);
    if (encoded.length > Math.ceil(MAX_MODEL_BYTES * 4 / 3) || !/^[\w-]+$/.test(encoded)) throw new Error();
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    if (base64url(bytes) !== encoded) throw new Error();
    return unpackModel(await transform(bytes, new DecompressionStream('deflate')));
  } catch {
    throw new Error(INVALID_LINK);
  }
}
