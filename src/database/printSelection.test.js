import { addDoc, doc, increment, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { get } from 'svelte/store';
import { beforeEach, expect, test, vi } from 'vitest';
import { addToPrintSelection, changeAmount, clearPrintSelection, countCustomers, downloadPdf, fromPrintItemData, isFor, printSelection, toLabels, updatePrintItem } from './printSelection';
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

const recipient = { id: 'a1', key: 1, name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' };
const sender = { name: 'Pempek Zaskia', phone: '', details: '' };

test.each([-1, 0, 1.5, null, '2'])('an amount of %j is rejected and not saved', async (amount) => {
    await expect(addToPrintSelection({ recipient, sender, amount })).rejects.toThrow('Jumlah');
    expect(addDoc).not.toHaveBeenCalled();
    await expect(updatePrintItem('p1', { sender, amount })).rejects.toThrow('Jumlah');
    expect(updateDoc).not.toHaveBeenCalled();
});

test('a valid choice is saved with only the recipient details using Firestore field names', async () => {
    await addToPrintSelection({ recipient, sender, amount: 2 });
    expect(addDoc.mock.calls[0][1]).toEqual({
        key: expect.any(Number),
        jumlah: 2,
        alamatId: 'a1',
        penerima: { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' },
        pengirim: { nama: 'Pempek Zaskia', hp: '', keterangan: '' },
    });
});

test('updating a print item writes Firestore field names', async () => {
    await updatePrintItem('p1', {
        sender: { name: 'Toko Melati', phone: 'HP. 0813', details: 'IG: @tokomelati' },
        amount: 4,
    });
    expect(updateDoc.mock.calls[0][1]).toEqual({
        pengirim: { nama: 'Toko Melati', hp: 'HP. 0813', keterangan: 'IG: @tokomelati' },
        jumlah: 4,
    });
});

test('a failed save reaches the caller', async () => {
    addDoc.mockRejectedValue(new Error('permission-denied'));
    await expect(addToPrintSelection({ recipient, sender, amount: 1 })).rejects.toThrow('permission-denied');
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
    const siti = { ...recipient, name: 'Siti' };
    expect(countCustomers([{ recipient }, { recipient: { ...recipient } }, { recipient: siti }])).toBe(2);
});

test('each address is repeated by its amount, and old bad rows do not break printing', () => {
    const items = [2, -1, 1.5, null].map((amount, id) => ({ id, amount }));
    expect(toLabels(items).map(label => label.id)).toEqual([0, 0, 2, 3]);
});

test('the list maps Firestore docs to English records, goes from loading to records, and is forgotten afterwards', () => {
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
    answer({
        docs: [{
            id: 'x',
            data: () => ({
                key: 10,
                jumlah: 1,
                alamatId: 'a1',
                penerima: { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' },
                pengirim: { nama: 'Pempek Zaskia', hp: 'WA: 0857', keterangan: 'IG: @pempekzaskia' },
            }),
        }],
        empty: false,
        metadata: { fromCache: true },
    });
    expect(value).toEqual({
        loading: false,
        failed: false,
        offline: false,
        items: [{
            id: 'x',
            key: 10,
            amount: 1,
            addressId: 'a1',
            recipient: { name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' },
            sender: { name: 'Pempek Zaskia', phone: 'WA: 0857', details: 'IG: @pempekzaskia' },
        }],
    });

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
    expect(seen[1]).toEqual({ loading: false, failed: false, offline: false, items: [{ id: 'x', amount: 1 }] });

    unsubscribe();
});

test('warm start emits cached items immediately and clears them if the first server snapshot is empty', () => {
    const cachedItems = [{ id: 'p1', amount: 2 }];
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
    const cachedItems = [{ id: 'p1', amount: 2 }];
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
    expect(readPrintSelectionCache()).toEqual([{ id: 'p1', amount: 3 }]);

    unsubscribe();
});

test('a refused PDF request is an error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500 })));
    await expect(downloadPdf()).rejects.toThrow('500');
    expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer token');
    vi.unstubAllGlobals();
});

test('fromPrintItemData handles null, partial, and legacy fields without throwing', () => {
    expect(fromPrintItemData(null, 'p0')).toEqual({ id: 'p0' });
    expect(fromPrintItemData({ penerima: null, pengirim: null, jumlah: null }, 'p1')).toEqual({
        id: 'p1',
        amount: null,
    });
    expect(fromPrintItemData({ penerima: { nama: 'Budi' }, pengirim: { nama: 'Toko' }, jumlah: -1 }, 'p2')).toEqual({
        id: 'p2',
        amount: -1,
        recipient: { name: 'Budi', phone: '', address: '' },
        sender: { name: 'Toko', phone: '', details: '' },
    });
    expect(fromPrintItemData({ jumlah: 1.5 }, 'p3')).toEqual({ id: 'p3', amount: 1.5 });
});

test('isFor matches by addressId first, falls back to details on legacy items, and handles missing recipient', () => {
    expect(isFor({ addressId: 'a1', recipient: { name: 'Other' } }, { id: 'a1', name: 'Budi' })).toBe(true);
    expect(isFor({ addressId: 'a2', recipient }, { id: 'a1', ...recipient })).toBe(false);
    expect(isFor({ recipient: { name: 'Budi', phone: '', address: '' } }, { id: 'a1', name: 'Budi' })).toBe(true);
    expect(isFor({}, { id: 'a1', name: 'Budi' })).toBe(false);
});

test('addToPrintSelection fills missing recipient phone and address with empty strings', async () => {
    await addToPrintSelection({ recipient: { id: 'a1', name: 'Budi' }, sender, amount: 1 });
    expect(addDoc.mock.calls[0][1]).toEqual({
        key: expect.any(Number),
        jumlah: 1,
        alamatId: 'a1',
        penerima: { nama: 'Budi', hp: '', alamat: '' },
        pengirim: { nama: 'Pempek Zaskia', hp: '', keterangan: '' },
    });
});

test('changeAmount increments jumlah on the Firestore document', async () => {
    doc.mockImplementation((db, col, id) => `${col}/${id}`);
    increment.mockImplementation(by => `INC(${by})`);
    await changeAmount('p1', -1);
    expect(updateDoc).toHaveBeenCalledExactlyOnceWith('terpilih/p1', { jumlah: 'INC(-1)' });
});
