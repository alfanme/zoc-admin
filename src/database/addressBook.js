import { addDoc, collection, deleteDoc, doc, orderBy, query, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { liveList } from './liveList';

// Every customer address, newest first.
export const addressBook = liveList(query(collection(db, 'alamat'), orderBy('key', 'desc')));

export const searchByName = (addresses, name) =>
    addresses.filter(address => address.nama.toLowerCase().includes(name.toLowerCase()));

// Updates the address when it has an id, otherwise adds it.
export const saveAddress = async ({ id, ...address }) => {
    const nama = address.nama?.trim();
    const hp = address.hp?.trim();
    const alamat = address.alamat?.trim();
    if (!nama || !hp || !alamat) {
        throw new Error('Nama, No. Hp, dan alamat wajib diisi.');
    }

    if (id) {
        await updateDoc(doc(db, 'alamat', id), { nama, hp, alamat });
    } else {
        await addDoc(collection(db, 'alamat'), { key: Date.now(), nama, hp, alamat });
    }
};

export const deleteAddress = (id) => deleteDoc(doc(db, 'alamat', id));
