import { addDoc, getDoc, getDocs, getDocsFromServer, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore';
import { beforeEach, expect, test, vi } from 'vitest';
import { addressBook, deleteAddress, saveAddress, searchAddresses } from './addressBook';

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('./session', () => ({}));
vi.mock('firebase/firestore', () => ({
    addDoc: vi.fn(),
    collection: vi.fn(),
    doc: vi.fn((db, ...path) => path.join('/')),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    getDocsFromServer: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
    Timestamp: class { constructor(seconds, nanoseconds) { this.seconds = seconds; this.nanoseconds = nanoseconds; } },
    updateDoc: vi.fn(),
    where: vi.fn(),
    writeBatch: vi.fn(),
}));

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
});

const budi = { name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' };
const budiDoc = { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' };

test('addressBook maps Firestore docs to English records on seed and delta snapshots and omits null or missing fields', async () => {
    onSnapshot.mockReturnValue(() => {});
    getDocsFromServer.mockResolvedValueOnce({
        docs: [
            {
                id: 'a1',
                data: () => ({ ...budiDoc, key: 10, updatedAt: { seconds: 10, nanoseconds: 0 } }),
                metadata: { hasPendingWrites: false },
            },
            {
                id: 'legacy',
                data: () => ({ nama: 'Legacy', hp: null, updatedAt: { seconds: 15, nanoseconds: 0 } }),
                metadata: { hasPendingWrites: false },
            },
            {
                id: 'gone',
                data: () => ({ ...budiDoc, key: 20, updatedAt: { seconds: 20, nanoseconds: 0 }, deletedAt: { seconds: 20, nanoseconds: 0 } }),
                metadata: { hasPendingWrites: false },
            },
        ],
    });

    const seen = [];
    const unsubscribe = addressBook.subscribe(v => seen.push(v));
    await settle();

    expect(seen[1].items).toEqual([
        { id: 'a1', key: 10, name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' },
        { id: 'legacy', name: 'Legacy' },
    ]);

    const onDelta = onSnapshot.mock.calls[0][2];
    onDelta({
        docs: [
            {
                id: 'a2',
                data: () => ({ nama: 'Siti', hp: '0813', alamat: 'Jl. Melati 2', key: 30, updatedAt: { seconds: 30, nanoseconds: 0 } }),
                metadata: { hasPendingWrites: false },
            },
        ],
    });

    expect(seen[2].items).toEqual([
        { id: 'a2', key: 30, name: 'Siti', phone: '0813', address: 'Jl. Melati 2' },
        { id: 'a1', key: 10, name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' },
        { id: 'legacy', name: 'Legacy' },
    ]);

    unsubscribe();
});

test.each(['name', 'phone', 'address'])('a blank %s is rejected and not saved', async (field) => {
    await expect(saveAddress({ ...budi, [field]: '  ' })).rejects.toThrow('wajib diisi');
    await expect(saveAddress({ ...budi, id: 'a1', [field]: '' })).rejects.toThrow('wajib diisi');
    expect(addDoc).not.toHaveBeenCalled();
    expect(writeBatch).not.toHaveBeenCalled();
});

test('a new address gets a key and updatedAt timestamp with Firestore field names', async () => {
    await saveAddress({ ...budi, name: ' Budi ' });
    expect(addDoc.mock.calls[0][1]).toEqual({
        ...budiDoc,
        key: expect.any(Number),
        updatedAt: 'SERVER_TIMESTAMP',
    });
});

test('an edit updates that address with updatedAt and updates copies in the print list without updatedAt', async () => {
    const batch = { update: vi.fn(), commit: vi.fn() };
    writeBatch.mockReturnValue(batch);
    getDoc.mockResolvedValue({ data: () => ({ ...budiDoc, key: 5 }) });
    const item = (ref, data) => ({ id: ref, ref, data: () => data });
    getDocs.mockResolvedValue({ docs: [
        item('same customer', { alamatId: 'a1', penerima: budiDoc }),
        item('saved without an id', { penerima: budiDoc }),
        item('namesake', { alamatId: 'a2', penerima: budiDoc }),
        item('someone else', { penerima: { ...budiDoc, nama: 'Siti' } }),
    ] });

    const details = { ...budi, address: 'Jl. Melati 2' };
    const firestoreDetails = { ...budiDoc, alamat: 'Jl. Melati 2' };
    await saveAddress({ ...details, id: 'a1', key: 5 });
    expect(batch.update.mock.calls).toEqual([
        ['alamat/a1', { ...firestoreDetails, updatedAt: 'SERVER_TIMESTAMP' }],
        ['same customer', { alamatId: 'a1', penerima: firestoreDetails }],
        ['saved without an id', { alamatId: 'a1', penerima: firestoreDetails }],
    ]);
    expect(batch.commit).toHaveBeenCalledOnce();
    expect(addDoc).not.toHaveBeenCalled();
});

test('deleting an address soft-deletes it with deletedAt and updatedAt timestamps', async () => {
    await deleteAddress('a1');
    expect(updateDoc).toHaveBeenCalledExactlyOnceWith('alamat/a1', {
        deletedAt: 'SERVER_TIMESTAMP',
        updatedAt: 'SERVER_TIMESTAMP',
    });
});

test.each([
    ['soft-deleted', { exists: () => true, data: () => ({ ...budiDoc, deletedAt: { seconds: 10, nanoseconds: 0 } }) }],
    ['missing', { exists: () => false, data: () => undefined }],
])('editing a %s address is rejected without touching Firestore', async (_, snapshot) => {
    getDoc.mockResolvedValueOnce(snapshot);
    getDocs.mockResolvedValueOnce({ docs: [] });

    await expect(saveAddress({ ...budi, id: 'a1' })).rejects.toThrow('sudah dihapus');
    expect(writeBatch).not.toHaveBeenCalled();
});

test('a failed save reaches the caller', async () => {
    addDoc.mockRejectedValueOnce(new Error('permission-denied'));
    await expect(saveAddress(budi)).rejects.toThrow('permission-denied');
});

test.each([
    ['UD', 'part of a name'],
    ['mawar', 'part of an address'],
    ['0812-3456', 'a phone number as it was typed'],
    ['0812 3456', 'a phone number typed another way'],
    ['08123456', 'the digits of a phone number'],
])('searching "%s" finds %s', (text) => {
    const budi = { name: 'Budi', phone: '0812-3456-7890', address: 'Jl. Mawar 1' };
    const siti = { name: 'Siti', phone: '0857-1111-2222', address: 'Jl. Melati 2' };
    const all = [budi, siti];
    expect(searchAddresses(all, text)).toEqual([budi]);
    expect(searchAddresses(all, ' ')).toBe(all);
});

test('missing or null fields on a legacy address do not match "undefined" or "null"', () => {
    const incomplete = { id: 'old', name: 'Budi' };
    const withNulls = { id: 'old-null', name: 'Budi', phone: null, address: null };
    expect(searchAddresses([incomplete], 'undefined')).toEqual([]);
    expect(searchAddresses([withNulls], 'null')).toEqual([]);
    expect(searchAddresses([incomplete, withNulls], 'budi')).toEqual([incomplete, withNulls]);
});
