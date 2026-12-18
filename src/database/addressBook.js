import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { liveList } from './liveList';
import { isFor } from './printSelection';

// Every customer address, newest first.
export const addressBook = liveList(query(collection(db, 'alamat'), orderBy('key', 'desc')));

export const searchByName = (addresses, name) =>
    addresses.filter(address => address.nama.toLowerCase().includes(name.toLowerCase()));

// Print list items hold a copy of the customer's details, so both change together.
const updateAddress = async (id, details) => {
    const [before, items] = await Promise.all([
        getDoc(doc(db, 'alamat', id)),
        getDocs(collection(db, 'terpilih')),
    ]);

    const batch = writeBatch(db);
    batch.update(doc(db, 'alamat', id), details);
    items.docs
        .filter(item => isFor(item.data(), { ...before.data(), id }))
        .forEach(item => batch.update(item.ref, { alamatId: id, penerima: details }));
    await batch.commit();
};

// Updates the address when it has an id, otherwise adds it.
export const saveAddress = async ({ id, ...address }) => {
    const nama = address.nama?.trim();
    const hp = address.hp?.trim();
    const alamat = address.alamat?.trim();
    if (!nama || !hp || !alamat) {
        throw new Error('Nama, No. Hp, dan alamat wajib diisi.');
    }

    if (id) {
        await updateAddress(id, { nama, hp, alamat });
    } else {
        await addDoc(collection(db, 'alamat'), { key: Date.now(), nama, hp, alamat });
    }
};

export const deleteAddress = (id) => deleteDoc(doc(db, 'alamat', id));
