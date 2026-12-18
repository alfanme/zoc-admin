import { addDoc, getDoc, getDocs, writeBatch } from 'firebase/firestore';
import { beforeEach, expect, test, vi } from 'vitest';
import { saveAddress, searchByName } from './addressBook';

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('./session', () => ({}));
vi.mock('firebase/firestore', () => ({
    addDoc: vi.fn(),
    collection: vi.fn(),
    deleteDoc: vi.fn(),
    doc: vi.fn((db, ...path) => path.join('/')),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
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

test('a new address gets a key', async () => {
    await saveAddress({ ...budi, nama: ' Budi ' });
    expect(addDoc.mock.calls[0][1]).toEqual({ ...budi, key: expect.any(Number) });
});

test('an edit updates that address and its copies in the print list', async () => {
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
        ['alamat/a1', details],
        ['same customer', { alamatId: 'a1', penerima: details }],
        ['saved without an id', { alamatId: 'a1', penerima: details }],
    ]);
    expect(batch.commit).toHaveBeenCalledOnce();
    expect(addDoc).not.toHaveBeenCalled();
});

test('a failed save reaches the caller', async () => {
    addDoc.mockRejectedValueOnce(new Error('permission-denied'));
    await expect(saveAddress(budi)).rejects.toThrow('permission-denied');
});

test('search ignores case and matches any part of the name', () => {
    const siti = { ...budi, nama: 'Siti' };
    expect(searchByName([budi, siti], 'UD')).toEqual([budi]);
    expect(searchByName([budi, siti], '')).toEqual([budi, siti]);
});
