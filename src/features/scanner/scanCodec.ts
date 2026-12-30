import { parseScanParam, scanOrder, type ScanColors } from './scanLogic';
import type { Face } from '@/core/cube';

export const SCAN_CODEC_VERSION = 1;
export const SCAN_CODEC_BYTES = 22;
export const SCAN_INVALID_MESSAGE = 'Mã quét không hợp lệ. Hãy dán chuỗi 54 ký tự, mã rút gọn hoặc liên kết ?scan=.';

const SYMBOLS = scanOrder;

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(text: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) return null;
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export function encodeScan(scan54: string) {
  if (!/^[FRBLUD]{54}$/.test(scan54)) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
  const bytes = new Uint8Array(SCAN_CODEC_BYTES);
  bytes[0] = SCAN_CODEC_VERSION;
  let bit = 0;
  for (let i = 0; i < 54; i++) {
    const value = SYMBOLS.indexOf(scan54[i] as Face);
    if (value < 0) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
    for (let b = 2; b >= 0; b--) {
      if (value & (1 << b)) {
        const pos = bit;
        bytes[1 + (pos >> 3)] |= 1 << (7 - (pos & 7));
      }
      bit++;
    }
  }
  return { ok: true as const, code: toBase64Url(bytes) };
}

export function decodeScan(code: string) {
  const bytes = fromBase64Url(code.trim());
  if (!bytes || bytes.length !== SCAN_CODEC_BYTES) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
  if (bytes[0] !== SCAN_CODEC_VERSION) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
  let scan = '';
  let bit = 0;
  for (let i = 0; i < 54; i++) {
    let value = 0;
    for (let b = 0; b < 3; b++) {
      const pos = bit;
      const set = bytes[1 + (pos >> 3)] & (1 << (7 - (pos & 7)));
      value = (value << 1) | (set ? 1 : 0);
      bit++;
    }
    if (value >= SYMBOLS.length) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
    scan += SYMBOLS[value];
  }
  return { ok: true as const, scan };
}

export function scanColorsToSymbols(scanColors: ScanColors) {
  const chars: string[] = [];
  for (const face of scanOrder) {
    for (const cell of scanColors[face]) {
      if (!cell) return null;
      chars.push(cell);
    }
  }
  return chars.join('');
}

export function extractScanToken(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (/[?&]scan=/.test(trimmed) || trimmed.includes('://')) {
      const url = trimmed.includes('://') ? new URL(trimmed) : new URL(trimmed, 'https://cubelab.invalid');
      const value = url.searchParams.get('scan');
      if (value) return value;
    }
  } catch {
    /* keep raw text */
  }
  return trimmed;
}

export function resolveScanToken(token: string) {
  const value = token.trim();
  if (!value) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
  if (value.length === 54 && /^[FRBLUD]{54}$/.test(value)) {
    const parsed = parseScanParam('?scan=' + value);
    if (!parsed) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
    return { ok: true as const, parsed, legacy: true };
  }
  const decoded = decodeScan(value);
  if (!decoded.ok) return decoded;
  const parsed = parseScanParam('?scan=' + decoded.scan);
  if (!parsed) return { ok: false as const, error: SCAN_INVALID_MESSAGE };
  return { ok: true as const, parsed, legacy: false };
}

export function resolveScanSearch(search: string) {
  const imported = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('scan');
  if (!imported) return { ok: false as const, absent: true as const };
  const resolved = resolveScanToken(imported);
  if (!resolved.ok) return { ok: false as const, absent: false as const, error: resolved.error };
  return { ok: true as const, parsed: resolved.parsed, legacy: resolved.legacy };
}

export function resolveScanPaste(input: string) {
  return resolveScanToken(extractScanToken(input));
}

export function scanShareLink(scan54: string, origin: string, pathname: string) {
  const encoded = encodeScan(scan54);
  if (!encoded.ok) return encoded;
  return { ok: true as const, href: origin + pathname + '?scan=' + encoded.code, code: encoded.code };
}
