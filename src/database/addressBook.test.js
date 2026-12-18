import { addDoc, doc, updateDoc } from 'firebase/firestore';
import { beforeEach, expect, test, vi } from 'vitest';
import { saveAddress, searchByName } from './addressBook';

vi.mock('./firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
    addDoc: vi.fn(),
    collection: vi.fn(),
    deleteDoc: vi.fn(),
    doc: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
    updateDoc: vi.fn(),
}));

beforeEach(() => vi.resetAllMocks());

const budi = { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' };

test.each(['nama', 'hp', 'alamat'])('a blank %s is rejected and not saved', async (field) => {
    await expect(saveAddress({ ...budi, [field]: '  ' })).rejects.toThrow('wajib diisi');
    await expect(saveAddress({ ...budi, id: 'a1', [field]: '' })).rejects.toThrow('wajib diisi');
    expect(addDoc).not.toHaveBeenCalled();
    expect(updateDoc).not.toHaveBeenCalled();
});

test('a new address gets a key', async () => {
    await saveAddress({ ...budi, nama: ' Budi ' });
    expect(addDoc.mock.calls[0][1]).toEqual({ ...budi, key: expect.any(Number) });
});

test('an edit updates that address and leaves its key alone', async () => {
    await saveAddress({ ...budi, id: 'a1', key: 5 });
    expect(doc).toHaveBeenCalledWith({}, 'alamat', 'a1');
    expect(updateDoc.mock.calls[0][1]).toEqual(budi);
    expect(addDoc).not.toHaveBeenCalled();
});

test('a failed save reaches the caller', async () => {
    addDoc.mockRejectedValue(new Error('permission-denied'));
    await expect(saveAddress(budi)).rejects.toThrow('permission-denied');
});

test('search ignores case and matches any part of the name', () => {
    const siti = { ...budi, nama: 'Siti' };
    expect(searchByName([budi, siti], 'UD')).toEqual([budi]);
    expect(searchByName([budi, siti], '')).toEqual([budi, siti]);
});
