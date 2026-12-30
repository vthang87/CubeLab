import { describe, expect, it } from 'vitest';
import { parseScanParam, scanOrder } from './scanLogic';
import { decodeScan, encodeScan, resolveScanPaste, resolveScanSearch, resolveScanToken, scanShareLink } from './scanCodec';

function randomScan() {
  const faces = scanOrder.flatMap(face => Array.from({ length: 9 }, () => face));
  for (let i = faces.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [faces[i], faces[j]] = [faces[j], faces[i]];
  }
  for (let i = 0; i < 6; i++) faces[i * 9 + 4] = scanOrder[i];
  return faces.join('');
}

describe('scan codec', () => {
  it('round-trips at least 50 random valid scans as compact base64url', () => {
    for (let i = 0; i < 50; i++) {
      const scan = randomScan();
      const encoded = encodeScan(scan);
      expect(encoded.ok).toBe(true);
      if (!encoded.ok) return;
      expect(encoded.code).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(encoded.code).not.toMatch(/[+/=]/);
      expect(encoded.code.length).toBeLessThanOrEqual(32);
      const decoded = decodeScan(encoded.code);
      expect(decoded).toEqual({ ok: true, scan });
    }
  });

  it('keeps the legacy 54-symbol ?scan= path', () => {
    const scan = 'F'.repeat(9) + 'R'.repeat(9) + 'B'.repeat(9) + 'L'.repeat(9) + 'U'.repeat(9) + 'D'.repeat(9);
    const resolved = resolveScanSearch('?scan=' + scan);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.legacy).toBe(true);
    expect(resolved.parsed.scan).toBe(scan);
    expect(parseScanParam('?scan=' + scan)?.scan).toBe(scan);
  });

  it('rejects corrupted or wrong-version base64url payloads', () => {
    const scan = randomScan();
    const encoded = encodeScan(scan);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(decodeScan(encoded.code.slice(0, -2) + '!!').ok).toBe(false);
    expect(resolveScanToken('@@@@').ok).toBe(false);
    const raw = Uint8Array.from(atob(encoded.code.replace(/-/g, '+').replace(/_/g, '/') + '=='), c => c.charCodeAt(0));
    raw[0] = 2;
    let binary = '';
    raw.forEach(b => {
      binary += String.fromCharCode(b);
    });
    const wrong = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    expect(decodeScan(wrong).ok).toBe(false);
  });

  it('round-trips a copied share link back to the same scan', () => {
    const scan = randomScan();
    const link = scanShareLink(scan, 'https://cubelab.example', '/app');
    expect(link.ok).toBe(true);
    if (!link.ok) return;
    const resolved = resolveScanPaste(link.href);
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.parsed.scan).toBe(scan);
  });

  it('accepts pasted raw, base64url and full URL values', () => {
    const scan = 'FFDFFUFFFRRUBRRURRBRRBBBBBBBLLLLLLLLUULUUFUUFDDRDDDDDD';
    const encoded = encodeScan(scan);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    const fromRaw = resolveScanPaste(scan);
    expect(fromRaw.ok).toBe(true);
    if (fromRaw.ok) expect(fromRaw.parsed.scan).toBe(scan);
    const fromCode = resolveScanPaste(encoded.code);
    expect(fromCode.ok).toBe(true);
    if (fromCode.ok) expect(fromCode.parsed.scan).toBe(scan);
    const fromUrl = resolveScanPaste('https://example.test/cubelab?scan=' + encoded.code);
    expect(fromUrl.ok).toBe(true);
    if (fromUrl.ok) expect(fromUrl.parsed.scan).toBe(scan);
  });
});
