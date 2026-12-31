import { getDocsFromServer, onSnapshot, query, where } from 'firebase/firestore';
import { get } from 'svelte/store';
import { beforeEach, expect, test, vi } from 'vitest';
import { syncedList } from './syncedList';

vi.mock('firebase/firestore', () => ({
    getDocsFromServer: vi.fn(),
    onSnapshot: vi.fn(),
    query: vi.fn((ref, constraint) => ({ ref, constraint })),
    Timestamp: class {
        constructor(seconds, nanoseconds) {
            this.seconds = seconds;
            this.nanoseconds = nanoseconds;
        }
    },
    where: vi.fn((field, op, value) => ({ field, op, value })),
}));

const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const makeDoc = (id, data, hasPendingWrites = false) => ({
    id,
    data: () => data,
    metadata: { hasPendingWrites },
});

beforeEach(() => {
    vi.clearAllMocks();
});

test('cold start fetches once from server, filters soft-deleted docs, sorts by key desc, writes cache, and starts delta listener', async () => {
    const writeCache = vi.fn();
    const stopDelta = vi.fn();
    onSnapshot.mockReturnValue(stopDelta);
    getDocsFromServer.mockResolvedValue({
        docs: [
            makeDoc('a1', { key: 10, nama: 'Old', updatedAt: { seconds: 100, nanoseconds: 5 } }),
            makeDoc('a2', { key: 30, nama: 'New', updatedAt: { seconds: 200, nanoseconds: 9 } }),
            makeDoc('a3', { key: 20, nama: 'Deleted', updatedAt: { seconds: 250, nanoseconds: 1 }, deletedAt: { seconds: 250, nanoseconds: 1 } }),
        ],
    });

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => null,
        writeCache,
    });

    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));
    expect(seen[0]).toEqual({ loading: true, failed: false, offline: false, items: [] });

    await settle();

    expect(getDocsFromServer).toHaveBeenCalledExactlyOnceWith('alamat-ref');
    expect(seen[1]).toEqual({
        loading: false,
        failed: false,
        offline: false,
        items: [
            { id: 'a2', key: 30, nama: 'New' },
            { id: 'a1', key: 10, nama: 'Old' },
        ],
    });
    expect(writeCache).toHaveBeenCalledOnce();
    expect(writeCache.mock.calls[0][0]).toEqual({
        version: 1,
        cursor: { seconds: 250, nanoseconds: 1 },
        fullSyncAt: expect.any(Number),
        items: [
            { id: 'a2', key: 30, nama: 'New' },
            { id: 'a1', key: 10, nama: 'Old' },
        ],
    });
    expect(where).toHaveBeenCalledWith('updatedAt', '>=', expect.objectContaining({ seconds: 250, nanoseconds: 1 }));
    expect(query).toHaveBeenCalledWith('alamat-ref', expect.objectContaining({ field: 'updatedAt', op: '>=' }));
    expect(onSnapshot).toHaveBeenCalledOnce();

    unsubscribe();
    expect(stopDelta).toHaveBeenCalledOnce();
    expect(get(store)).toEqual({ loading: true, failed: false, offline: false, items: [] });
});

test('cold start uses zero cursor when legacy docs have no updatedAt', async () => {
    const writeCache = vi.fn();
    onSnapshot.mockReturnValue(() => {});
    getDocsFromServer.mockResolvedValue({
        docs: [makeDoc('legacy', { key: 1, nama: 'Legacy' })],
    });

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => null,
        writeCache,
    });
    const unsubscribe = store.subscribe(() => {});
    await settle();

    expect(writeCache.mock.calls[0][0].cursor).toEqual({ seconds: 0, nanoseconds: 0 });
    expect(where).toHaveBeenCalledWith('updatedAt', '>=', expect.objectContaining({ seconds: 0, nanoseconds: 0 }));
    unsubscribe();
});

test('warm start emits cache immediately, applies deltas, ignores unconfirmed cursors, and skips unchanged boundary docs', async () => {
    const writeCache = vi.fn();
    const stopDelta = vi.fn();
    onSnapshot.mockReturnValue(stopDelta);
    const cached = {
        version: 1,
        cursor: { seconds: 100, nanoseconds: 10 },
        fullSyncAt: Date.now(),
        items: [
            { id: 'a2', key: 20, nama: 'Siti' },
            { id: 'a1', key: 10, nama: 'Budi' },
        ],
    };

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => cached,
        writeCache,
    });

    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));

    expect(getDocsFromServer).not.toHaveBeenCalled();
    expect(seen).toHaveLength(1);
    expect(seen[0]).toEqual({ loading: false, failed: false, offline: false, items: cached.items });

    expect(onSnapshot.mock.calls[0][1]).toEqual({ includeMetadataChanges: true });
    const onDelta = onSnapshot.mock.calls[0][2];

    // Unchanged boundary doc with same cursor: no emit, no cache write.
    onDelta({ docs: [makeDoc('a2', { key: 20, nama: 'Siti', updatedAt: { seconds: 100, nanoseconds: 10 } })] });
    expect(seen).toHaveLength(1);
    expect(writeCache).not.toHaveBeenCalled();

    // Pending local writes (whether null serverTimestamp or preset Timestamp) are skipped
    // so a rejected/rolled-back write can never leave a phantom record in memory or cache.
    onDelta({
        docs: [
            makeDoc('a3', { key: 30, nama: 'PendingNull', updatedAt: null }, true),
            makeDoc('a1', { key: 10, nama: 'Budi Pending', updatedAt: { seconds: 999, nanoseconds: 0 } }, true),
        ],
    });
    expect(seen).toHaveLength(1);
    expect(writeCache).not.toHaveBeenCalled();

    // Confirmed edit + soft-delete advances cursor and removes deleted item.
    onDelta({
        docs: [
            makeDoc('a2', { key: 20, nama: 'Siti', updatedAt: { seconds: 100, nanoseconds: 25 }, deletedAt: { seconds: 100, nanoseconds: 25 } }),
            makeDoc('a3', { key: 30, nama: 'Confirmed', updatedAt: { seconds: 100, nanoseconds: 50 } }),
        ],
    });
    expect(seen).toHaveLength(2);
    expect(seen[1].items.map(i => i.nama)).toEqual(['Confirmed', 'Budi']);
    expect(writeCache).toHaveBeenCalledOnce();
    expect(writeCache.mock.calls[0][0].cursor).toEqual({ seconds: 100, nanoseconds: 50 });

    // Confirmed timestamp advancement without record change still persists cursor.
    onDelta({
        docs: [
            makeDoc('a3', { key: 30, nama: 'Confirmed', updatedAt: { seconds: 101, nanoseconds: 0 } }),
        ],
    });
    expect(seen).toHaveLength(2);
    expect(writeCache).toHaveBeenCalledTimes(2);
    expect(writeCache.mock.calls[1][0].cursor).toEqual({ seconds: 101, nanoseconds: 0 });

    unsubscribe();
    expect(stopDelta).toHaveBeenCalledOnce();
});

test('offline cold start emits offline state, retries on online event, and cleans up listener on unsubscribe', async () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    getDocsFromServer.mockRejectedValueOnce({ code: 'unavailable' });
    onSnapshot.mockReturnValue(() => {});

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => null,
        writeCache: vi.fn(),
    });
    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));
    await settle();

    expect(seen[1]).toEqual({ loading: false, failed: false, offline: true, items: [] });

    getDocsFromServer.mockResolvedValueOnce({
        docs: [makeDoc('a1', { key: 1, nama: 'Back', updatedAt: { seconds: 10, nanoseconds: 0 } })],
    });
    window.dispatchEvent(new Event('online'));
    await settle();

    expect(getDocsFromServer).toHaveBeenCalledTimes(2);
    expect(seen[2]).toEqual({ loading: false, failed: false, offline: false, items: [{ id: 'a1', key: 1, nama: 'Back' }] });

    // Test cleanup when unsubscribed while waiting for online event.
    getDocsFromServer.mockRejectedValueOnce({ code: 'unavailable' });
    const store2 = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => null,
        writeCache: vi.fn(),
    });
    const unsubscribe2 = store2.subscribe(() => {});
    await settle();
    unsubscribe2();
    expect(removeSpy).toHaveBeenCalledWith('online', expect.any(Function));
    removeSpy.mockRestore();
    unsubscribe();
});

test('non-offline cold start error emits failed state', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getDocsFromServer.mockRejectedValueOnce({ code: 'permission-denied' });

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => null,
        writeCache: vi.fn(),
    });
    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));
    await settle();

    expect(seen[1]).toEqual({ loading: false, failed: true, offline: false, items: [] });
    unsubscribe();
});

test('stale cache shows cached items immediately and performs background resync', async () => {
    const writeCache = vi.fn();
    onSnapshot.mockReturnValue(() => {});
    const oldTime = Date.now() - 40 * 24 * 60 * 60 * 1000;
    const cached = {
        version: 1,
        cursor: { seconds: 50, nanoseconds: 0 },
        fullSyncAt: oldTime,
        items: [{ id: 'a1', key: 1, nama: 'Cached' }],
    };

    getDocsFromServer.mockResolvedValueOnce({
        docs: [makeDoc('a2', { key: 2, nama: 'Fresh', updatedAt: { seconds: 80, nanoseconds: 0 } })],
    });

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => cached,
        writeCache,
        resyncIntervalMs: 30 * 24 * 60 * 60 * 1000,
    });
    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));

    expect(seen[0].items).toEqual([{ id: 'a1', key: 1, nama: 'Cached' }]);
    await settle();

    expect(getDocsFromServer).toHaveBeenCalledOnce();
    expect(seen[1].items).toEqual([{ id: 'a2', key: 2, nama: 'Fresh' }]);
    expect(writeCache).toHaveBeenCalledOnce();
    expect(writeCache.mock.calls[0][0].cursor).toEqual({ seconds: 80, nanoseconds: 0 });
    expect(onSnapshot).toHaveBeenCalledOnce();
    unsubscribe();
});

test('failed background resync keeps cached items and falls back to delta listener', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    onSnapshot.mockReturnValue(() => {});
    const oldTime = Date.now() - 40 * 24 * 60 * 60 * 1000;
    const cached = {
        version: 1,
        cursor: { seconds: 50, nanoseconds: 0 },
        fullSyncAt: oldTime,
        items: [{ id: 'a1', key: 1, nama: 'Cached' }],
    };

    getDocsFromServer.mockRejectedValueOnce(new Error('network error'));

    const store = syncedList({
        collectionRef: 'alamat-ref',
        readCache: () => cached,
        writeCache: vi.fn(),
        resyncIntervalMs: 30 * 24 * 60 * 60 * 1000,
    });
    const seen = [];
    const unsubscribe = store.subscribe(v => seen.push(v));
    await settle();

    expect(seen).toHaveLength(1);
    expect(seen[0]).toEqual({ loading: false, failed: false, offline: false, items: cached.items });
    expect(onSnapshot).toHaveBeenCalledOnce();
    expect(where).toHaveBeenCalledWith('updatedAt', '>=', expect.objectContaining({ seconds: 50, nanoseconds: 0 }));
    unsubscribe();
});

test('offline cold start retries via backoff timer without an online event and cancels timer on unsubscribe', async () => {
    vi.useFakeTimers();
    try {
        onSnapshot.mockReturnValue(() => {});
        getDocsFromServer.mockRejectedValueOnce({ code: 'unavailable' });

        const store = syncedList({
            collectionRef: 'alamat-ref',
            readCache: () => null,
            writeCache: vi.fn(),
        });
        const seen = [];
        const unsubscribe = store.subscribe(v => seen.push(v));
        await Promise.resolve();
        await Promise.resolve();

        expect(seen[1]).toEqual({ loading: false, failed: false, offline: true, items: [] });

        getDocsFromServer.mockResolvedValueOnce({
            docs: [makeDoc('a1', { key: 1, nama: 'Recovered', updatedAt: { seconds: 10, nanoseconds: 0 } })],
        });
        await vi.advanceTimersByTimeAsync(3000);

        expect(getDocsFromServer).toHaveBeenCalledTimes(2);
        expect(seen[2]).toEqual({ loading: false, failed: false, offline: false, items: [{ id: 'a1', key: 1, nama: 'Recovered' }] });
        unsubscribe();

        // Verify unsubscribing cancels the pending backoff timer.
        getDocsFromServer.mockClear();
        getDocsFromServer.mockRejectedValueOnce({ code: 'unavailable' });
        const store2 = syncedList({
            collectionRef: 'alamat-ref',
            readCache: () => null,
            writeCache: vi.fn(),
        });
        const unsubscribe2 = store2.subscribe(() => {});
        await Promise.resolve();
        await Promise.resolve();
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);

        unsubscribe2();
        await vi.advanceTimersByTimeAsync(15000);
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);
    } finally {
        vi.useRealTimers();
    }
});
