import { addDoc, getDoc, getDocs, updateDoc, writeBatch } from 'firebase/firestore';
import { beforeEach, expect, test, vi } from 'vitest';
import { deleteAddress, saveAddress, searchAddresses } from './addressBook';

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

beforeEach(() => vi.clearAllMocks());

const budi = { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' };

test.each(['nama', 'hp', 'alamat'])('a blank %s is rejected and not saved', async (field) => {
    await expect(saveAddress({ ...budi, [field]: '  ' })).rejects.toThrow('wajib diisi');
    await expect(saveAddress({ ...budi, id: 'a1', [field]: '' })).rejects.toThrow('wajib diisi');
    expect(addDoc).not.toHaveBeenCalled();
    expect(writeBatch).not.toHaveBeenCalled();
});

test('a new address gets a key and updatedAt timestamp', async () => {
    await saveAddress({ ...budi, nama: ' Budi ' });
    expect(addDoc.mock.calls[0][1]).toEqual({
        ...budi,
        key: expect.any(Number),
        updatedAt: 'SERVER_TIMESTAMP',
    });
});

test('an edit updates that address with updatedAt and updates copies in the print list without updatedAt', async () => {
    const batch = { update: vi.fn(), commit: vi.fn() };
    writeBatch.mockReturnValue(batch);
    getDoc.mockResolvedValue({ data: () => ({ ...budi, key: 5 }) });
    const item = (ref, data) => ({ ref, data: () => data });
    getDocs.mockResolvedValue({ docs: [
        item('same customer', { alamatId: 'a1', penerima: budi }),
        item('saved without an id', { penerima: budi }),
        item('namesake', { alamatId: 'a2', penerima: budi }),
        item('someone else', { penerima: { ...budi, nama: 'Siti' } }),
    ] });

    const details = { ...budi, alamat: 'Jl. Melati 2' };
    await saveAddress({ ...details, id: 'a1', key: 5 });
    expect(batch.update.mock.calls).toEqual([
        ['alamat/a1', { ...details, updatedAt: 'SERVER_TIMESTAMP' }],
        ['same customer', { alamatId: 'a1', penerima: details }],
        ['saved without an id', { alamatId: 'a1', penerima: details }],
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
    ['soft-deleted', { exists: () => true, data: () => ({ ...budi, deletedAt: { seconds: 10, nanoseconds: 0 } }) }],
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
    const budi = { nama: 'Budi', hp: '0812-3456-7890', alamat: 'Jl. Mawar 1' };
    const siti = { nama: 'Siti', hp: '0857-1111-2222', alamat: 'Jl. Melati 2' };
    const all = [budi, siti];
    expect(searchAddresses(all, text)).toEqual([budi]);
    expect(searchAddresses(all, ' ')).toBe(all);
});

test('missing fields on a legacy address do not match "undefined"', () => {
    const incomplete = { id: 'old', nama: 'Budi' };
    expect(searchAddresses([incomplete], 'undefined')).toEqual([]);
    expect(searchAddresses([incomplete], 'budi')).toEqual([incomplete]);
});
