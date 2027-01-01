import { addDoc, collection, doc, getDoc, getDocs, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { readAddressCache, writeAddressCache } from './addressCache';
import { db } from './firebase';
import { fromPrintItemData, isFor } from './printSelection';
import { syncedList } from './syncedList';

const fromAddressData = (data, id) => {
    if (!data || typeof data !== 'object') return { id };
    const record = { id };
    if (data.key != null) record.key = data.key;
    if (data.nama != null) record.name = data.nama;
    if (data.hp != null) record.phone = data.hp;
    if (data.alamat != null) record.address = data.alamat;
    return record;
};

const toFirestoreAddress = ({ name, phone, address }) => ({
    nama: name,
    hp: phone,
    alamat: address,
});

// Every customer address, newest first. Seeded once into localStorage, then kept fresh via deltas.
export const addressBook = syncedList({
    collectionRef: collection(db, 'alamat'),
    readCache: readAddressCache,
    writeCache: writeAddressCache,
    fromData: fromAddressData,
});

const searchIndex = new WeakMap();

const getSearchEntry = (record) => {
    let entry = searchIndex.get(record);
    if (!entry) {
        const name = record.name ?? '';
        const phone = record.phone ?? '';
        const address = record.address ?? '';
        entry = {
            text: `${name}\n${phone}\n${address}`.toLowerCase(),
            digits: `${phone}`.replace(/\D/g, ''),
        };
        searchIndex.set(record, entry);
    }
    return entry;
};

// Finds text in the name, phone number or address. Phone numbers are stored the way they
// were typed, so a number is compared by its digits only.
export const searchAddresses = (addresses, text) => {
    const wanted = text.trim().toLowerCase();
    if (!wanted) return addresses;
    const digits = /^[\d\s+().-]+$/.test(wanted) && wanted.replace(/\D/g, '');

    return addresses.filter(record => {
        const entry = getSearchEntry(record);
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

    const beforeRecord = fromAddressData(beforeData, id);
    const firestoreDetails = toFirestoreAddress(details);
    const batch = writeBatch(db);
    batch.update(doc(db, 'alamat', id), { ...firestoreDetails, updatedAt: serverTimestamp() });
    items.docs
        .filter(item => isFor(fromPrintItemData(item.data(), item.id), beforeRecord))
        .forEach(item => batch.update(item.ref, { alamatId: id, penerima: firestoreDetails }));
    await batch.commit();
};

// Updates the address when it has an id, otherwise adds it.
export const saveAddress = async ({ id, ...record }) => {
    const name = record.name?.trim();
    const phone = record.phone?.trim();
    const address = record.address?.trim();
    if (!name || !phone || !address) {
        throw new Error('Nama, No. Hp, dan alamat wajib diisi.');
    }

    if (id) {
        await updateAddress(id, { name, phone, address });
    } else {
        await addDoc(collection(db, 'alamat'), {
            key: Date.now(),
            ...toFirestoreAddress({ name, phone, address }),
            updatedAt: serverTimestamp(),
        });
    }
};

// Soft-delete so incremental delta listeners on other admins' devices observe deletions
// without re-reading the full collection.
export const deleteAddress = (id) =>
    updateDoc(doc(db, 'alamat', id), { deletedAt: serverTimestamp(), updatedAt: serverTimestamp() });
