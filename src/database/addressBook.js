import { addDoc, collection, doc, getDoc, getDocs, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { readAddressCache, writeAddressCache } from './addressCache';
import { db } from './firebase';
import { isFor } from './printSelection';
import { syncedList } from './syncedList';

// Every customer address, newest first. Seeded once into localStorage, then kept fresh via deltas.
export const addressBook = syncedList({
    collectionRef: collection(db, 'alamat'),
    readCache: readAddressCache,
    writeCache: writeAddressCache,
});

const searchIndex = new WeakMap();

const getSearchEntry = (address) => {
    let entry = searchIndex.get(address);
    if (!entry) {
        const { nama = '', hp = '', alamat = '' } = address;
        entry = {
            text: `${nama}\n${hp}\n${alamat}`.toLowerCase(),
            digits: `${hp}`.replace(/\D/g, ''),
        };
        searchIndex.set(address, entry);
    }
    return entry;
};

// Finds text in the name, phone number or address. Phone numbers are stored the way they
// were typed, so a number is compared by its digits only.
export const searchAddresses = (addresses, text) => {
    const wanted = text.trim().toLowerCase();
    if (!wanted) return addresses;
    const digits = /^[\d\s+().-]+$/.test(wanted) && wanted.replace(/\D/g, '');

    return addresses.filter(address => {
        const entry = getSearchEntry(address);
        return entry.text.includes(wanted) || (digits && entry.digits.includes(digits));
    });
};

// Print list items hold a copy of the customer's details, so both change together.
const updateAddress = async (id, details) => {
    const [before, items] = await Promise.all([
        getDoc(doc(db, 'alamat', id)),
        getDocs(collection(db, 'terpilih')),
    ]);
    const beforeData = before.data();
    if (before.exists?.() === false || !beforeData || beforeData.deletedAt) {
        throw new Error('Pelanggan ini sudah dihapus.');
    }

    const batch = writeBatch(db);
    batch.update(doc(db, 'alamat', id), { ...details, updatedAt: serverTimestamp() });
    items.docs
        .filter(item => isFor(item.data(), { ...beforeData, id }))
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
        await addDoc(collection(db, 'alamat'), { key: Date.now(), nama, hp, alamat, updatedAt: serverTimestamp() });
    }
};

// Soft-delete so incremental delta listeners on other admins' devices observe deletions
// without re-reading the full collection.
export const deleteAddress = (id) =>
    updateDoc(doc(db, 'alamat', id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() });
