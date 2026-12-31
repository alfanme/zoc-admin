import { addDoc, doc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { get } from 'svelte/store';
import { beforeEach, expect, test, vi } from 'vitest';
import { addToPrintSelection, clearPrintSelection, countCustomers, downloadPdf, printSelection, toLabels, updatePrintItem } from './printSelection';
import { readPrintSelectionCache, writePrintSelectionCache } from './printSelectionCache';

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('./session', () => ({ getToken: async () => 'token' }));
vi.mock('firebase/firestore', () => ({
    addDoc: vi.fn(),
    collection: vi.fn(),
    deleteDoc: vi.fn(),
    doc: vi.fn(),
    increment: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
    updateDoc: vi.fn(),
    writeBatch: vi.fn(),
}));

beforeEach(() => {
    vi.resetAllMocks();
    localStorage.clear();
});

const penerima = { id: 'a1', key: 1, nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' };
const pengirim = { nama: 'Pempek Zaskia', hp: '', keterangan: '' };

test.each([-1, 0, 1.5, null, '2'])('an amount of %j is rejected and not saved', async (jumlah) => {
    await expect(addToPrintSelection({ penerima, pengirim, jumlah })).rejects.toThrow('Jumlah');
    expect(addDoc).not.toHaveBeenCalled();
    await expect(updatePrintItem('p1', { pengirim, jumlah })).rejects.toThrow('Jumlah');
    expect(updateDoc).not.toHaveBeenCalled();
});

test('a valid choice is saved with only the recipient details', async () => {
    await addToPrintSelection({ penerima, pengirim, jumlah: 2 });
    expect(addDoc.mock.calls[0][1]).toEqual({
        key: expect.any(Number),
        jumlah: 2,
        alamatId: 'a1',
        penerima: { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' },
        pengirim,
    });
});

test('a failed save reaches the caller', async () => {
    addDoc.mockRejectedValue(new Error('permission-denied'));
    await expect(addToPrintSelection({ penerima, pengirim, jumlah: 1 })).rejects.toThrow('permission-denied');
});

test('clearing removes exactly the items that were shown, all at once', async () => {
    const batch = { delete: vi.fn(), commit: vi.fn() };
    writeBatch.mockReturnValue(batch);
    doc.mockImplementation((db, collection, id) => id);
    await clearPrintSelection([{ id: 'p1' }, { id: 'p2' }]);
    expect(batch.delete.mock.calls).toEqual([['p1'], ['p2']]);
    expect(batch.commit).toHaveBeenCalledOnce();
});

test('a customer with two senders counts as one customer', () => {
    const siti = { ...penerima, nama: 'Siti' };
    expect(countCustomers([{ penerima }, { penerima: { ...penerima } }, { penerima: siti }])).toBe(2);
});

test('each address is repeated by its amount, and old bad rows do not break printing', () => {
    const items = [2, -1, 1.5, null].map((jumlah, id) => ({ id, jumlah }));
    expect(toLabels(items).map(label => label.id)).toEqual([0, 0, 2, 3]);
});

test('the list goes from loading to plain records, and is forgotten afterwards', () => {
    const stopListening = vi.fn();
    onSnapshot.mockReturnValue(stopListening);
    let value;
    const unsubscribe = printSelection.subscribe(v => value = v);
    expect(value.loading).toBe(true);

    const answer = onSnapshot.mock.calls[0][2];
    answer({ docs: [], empty: true, metadata: { fromCache: true } });
    expect(value).toEqual({ loading: false, failed: false, offline: true, items: [] });
    answer({ docs: [], empty: true, metadata: { fromCache: false } });
    expect(value.offline).toBe(false);
    answer({ docs: [{ id: 'x', data: () => ({ jumlah: 1 }) }], empty: false, metadata: { fromCache: true } });
    expect(value).toEqual({ loading: false, failed: false, offline: false, items: [{ id: 'x', jumlah: 1 }] });

    unsubscribe();
    expect(stopListening).toHaveBeenCalled();
    onSnapshot.mockReturnValue(stopListening);
    expect(get(printSelection).items).toEqual([]);
});

test('a failed load stops loading and is reported', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    onSnapshot.mockReturnValue(() => {});
    let value;
    const unsubscribe = printSelection.subscribe(v => value = v);
    onSnapshot.mock.calls[0][3](new Error('permission-denied'));
    expect(value).toEqual({ loading: false, failed: true, offline: false, items: [] });
    unsubscribe();
});

test('a metadata-only snapshot with no doc changes does not emit again', () => {
    onSnapshot.mockReturnValue(() => {});
    const seen = [];
    const unsubscribe = printSelection.subscribe(v => seen.push(v));
    const answer = onSnapshot.mock.calls[0][2];

    const docs = [{ id: 'x', data: () => ({ jumlah: 1 }) }];
    answer({ docs, empty: false, metadata: { fromCache: true }, docChanges: () => [{ type: 'added' }] });
    answer({ docs, empty: false, metadata: { fromCache: false }, docChanges: () => [] });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toEqual({ loading: false, failed: false, offline: false, items: [{ id: 'x', jumlah: 1 }] });

    unsubscribe();
});

test('warm start emits cached items immediately and clears them if the first server snapshot is empty', () => {
    const cachedItems = [{ id: 'p1', jumlah: 2 }];
    writePrintSelectionCache(cachedItems);
    onSnapshot.mockReturnValue(() => {});

    const seen = [];
    const unsubscribe = printSelection.subscribe(v => seen.push(v));
    expect(seen).toEqual([{ loading: false, failed: false, offline: false, items: cachedItems }]);

    const answer = onSnapshot.mock.calls[0][2];
    answer({ docs: [], empty: true, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] });
    expect(seen[1]).toEqual({ loading: false, failed: false, offline: false, items: [] });
    expect(readPrintSelectionCache()).toEqual([]);

    unsubscribe();
});

test('warm start ignores an unconfirmed empty cache snapshot until the server confirms', () => {
    const cachedItems = [{ id: 'p1', jumlah: 2 }];
    writePrintSelectionCache(cachedItems);
    onSnapshot.mockReturnValue(() => {});

    const seen = [];
    const unsubscribe = printSelection.subscribe(v => seen.push(v));
    expect(seen).toEqual([{ loading: false, failed: false, offline: false, items: cachedItems }]);

    const answer = onSnapshot.mock.calls[0][2];
    answer({ docs: [], empty: true, metadata: { fromCache: true, hasPendingWrites: false }, docChanges: () => [] });
    expect(seen).toHaveLength(1);
    expect(readPrintSelectionCache()).toEqual(cachedItems);

    answer({ docs: [], empty: true, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] });
    expect(seen).toHaveLength(2);
    expect(seen[1]).toEqual({ loading: false, failed: false, offline: false, items: [] });
    expect(readPrintSelectionCache()).toEqual([]);

    unsubscribe();
});

test('writes cache only on server-confirmed snapshots and avoids duplicate emit when confirming', () => {
    onSnapshot.mockReturnValue(() => {});

    const seen = [];
    const unsubscribe = printSelection.subscribe(v => seen.push(v));
    const answer = onSnapshot.mock.calls[0][2];
    const docs = [{ id: 'p1', data: () => ({ jumlah: 3 }) }];

    // fromCache snapshot updates UI but must not write to localStorage.
    answer({ docs, empty: false, metadata: { fromCache: true, hasPendingWrites: false }, docChanges: () => [{ type: 'added' }] });
    expect(seen).toHaveLength(2);
    expect(readPrintSelectionCache()).toBeNull();

    // Pending write snapshot must not write to localStorage.
    answer({ docs, empty: false, metadata: { fromCache: false, hasPendingWrites: true }, docChanges: () => [] });
    expect(seen).toHaveLength(2);
    expect(readPrintSelectionCache()).toBeNull();

    // Server-confirmed snapshot with no doc changes persists cache without emitting again.
    answer({ docs, empty: false, metadata: { fromCache: false, hasPendingWrites: false }, docChanges: () => [] });
    expect(seen).toHaveLength(2);
    expect(readPrintSelectionCache()).toEqual([{ id: 'p1', jumlah: 3 }]);

    unsubscribe();
});

test('a refused PDF request is an error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    await expect(downloadPdf()).rejects.toThrow('500');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer token');
    vi.unstubAllGlobals();
});
