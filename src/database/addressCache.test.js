import { beforeEach, expect, test, vi } from 'vitest';
import { clearAddressCache, readAddressCache, writeAddressCache } from './addressCache';

beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

const validCache = {
    version: 1,
    cursor: { seconds: 100, nanoseconds: 25 },
    fullSyncAt: 1700000000000,
    items: [{ id: 'a1', key: 1, name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' }],
};

test('writes, reads, and clears a valid cache entry', () => {
    expect(readAddressCache()).toBeNull();
    writeAddressCache(validCache);
    expect(readAddressCache()).toEqual(validCache);

    clearAddressCache();
    expect(readAddressCache()).toBeNull();
});

test('accepts cache entries without fullSyncAt for backwards compatibility', () => {
    const { fullSyncAt, ...withoutFullSyncAt } = validCache;
    writeAddressCache(withoutFullSyncAt);
    expect(readAddressCache()).toEqual(withoutFullSyncAt);
});

test('ignores legacy cache key on read and removes it on write and clear', () => {
    const legacyKey = `zoc-admin:alamat:v1:${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default'}`;
    localStorage.setItem(legacyKey, JSON.stringify(validCache));
    expect(readAddressCache()).toBeNull();

    writeAddressCache(validCache);
    expect(localStorage.getItem(legacyKey)).toBeNull();

    localStorage.setItem(legacyKey, JSON.stringify(validCache));
    clearAddressCache();
    expect(localStorage.getItem(legacyKey)).toBeNull();
});

test.each([
    ['invalid JSON', '{not json'],
    ['wrong version', JSON.stringify({ ...validCache, version: 2 })],
    ['non-array items', JSON.stringify({ ...validCache, items: {} })],
    ['item missing id', JSON.stringify({ ...validCache, items: [{ name: 'Budi' }] })],
    ['null item', JSON.stringify({ ...validCache, items: [null] })],
    ['non-string id', JSON.stringify({ ...validCache, items: [{ id: 123 }] })],
    ['invalid fullSyncAt', JSON.stringify({ ...validCache, fullSyncAt: 'yesterday' })],
    ['invalid cursor', JSON.stringify({ ...validCache, cursor: { seconds: '1', nanoseconds: 0 } })],
])('rejects %s', (_, raw) => {
    const key = `zoc-admin:addresses:v1:${import.meta.env.VITE_FIREBASE_PROJECT_ID || 'default'}`;
    localStorage.setItem(key, raw);
    expect(readAddressCache()).toBeNull();
});

test('degrades gracefully when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('denied'); });

    expect(readAddressCache()).toBeNull();
    expect(() => writeAddressCache(validCache)).not.toThrow();
    expect(() => clearAddressCache()).not.toThrow();
});
