import { beforeEach, expect, test, vi } from 'vitest';
import {
    clearPrintSelectionCache,
    readPrintSelectionCache,
    writePrintSelectionCache,
} from './printSelectionCache';

beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

const items = [{ id: 'p1', jumlah: 2, alamatId: 'a1', penerima: { nama: 'Budi' }, pengirim: { nama: 'Pempek Zaskia' } }];

test('writes, reads, and clears valid cached print selection items', () => {
    expect(readPrintSelectionCache()).toBeNull();
    writePrintSelectionCache(items);
    expect(readPrintSelectionCache()).toEqual(items);

    clearPrintSelectionCache();
    expect(readPrintSelectionCache()).toBeNull();
});

test.each([
    ['invalid JSON', '{not json'],
    ['wrong version', JSON.stringify({ version: 2, items })],
    ['non-array items', JSON.stringify({ version: 1, items: {} })],
    ['item missing id', JSON.stringify({ version: 1, items: [{ jumlah: 1 }] })],
    ['null item', JSON.stringify({ version: 1, items: [null] })],
    ['non-string id', JSON.stringify({ version: 1, items: [{ id: 123 }] })],
])('rejects %s', (_, raw) => {
    const key = `zoc-admin:terpilih:v1:${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default'}`;
    localStorage.setItem(key, raw);
    expect(readPrintSelectionCache()).toBeNull();
});

test('degrades gracefully when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('denied'); });

    expect(readPrintSelectionCache()).toBeNull();
    expect(() => writePrintSelectionCache(items)).not.toThrow();
    expect(() => clearPrintSelectionCache()).not.toThrow();
});
