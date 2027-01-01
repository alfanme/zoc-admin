import { addDoc, collection, deleteDoc, doc, increment, orderBy, query, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { liveList } from './liveList';
import { readPrintSelectionCache, writePrintSelectionCache } from './printSelectionCache';
import { getToken } from './session';

export const fromPrintItemData = (data, id) => {
    if (!data || typeof data !== 'object') return { id };
    const item = { id };
    if (data.key !== undefined) item.key = data.key;
    if (data.jumlah !== undefined) item.amount = data.jumlah;
    if (data.alamatId !== undefined) item.addressId = data.alamatId;
    if (data.penerima && typeof data.penerima === 'object') {
        item.recipient = {
            name: data.penerima.nama ?? '',
            phone: data.penerima.hp ?? '',
            address: data.penerima.alamat ?? '',
        };
    }
    if (data.pengirim && typeof data.pengirim === 'object') {
        item.sender = {
            name: data.pengirim.nama ?? '',
            phone: data.pengirim.hp ?? '',
            details: data.pengirim.keterangan ?? '',
        };
    }
    return item;
};

const toFirestoreSender = ({ name, phone = '', details = '' }) => ({
    nama: name,
    hp: phone,
    keterangan: details,
});

// The addresses chosen for printing, in the order they were chosen.
export const printSelection = liveList(
    query(collection(db, 'terpilih'), orderBy('key')),
    { readCache: readPrintSelectionCache, writeCache: writePrintSelectionCache, fromData: fromPrintItemData },
);

// Whether a print list item is for this customer. Items saved before they held the
// customer's id are matched by their details.
export const isFor = (item, customer) => item.addressId
    ? item.addressId === customer.id
    : ['name', 'phone', 'address'].every(field => (item.recipient?.[field] ?? '') === (customer[field] ?? ''));

const checkAmount = (amount) => {
    if (!Number.isInteger(amount) || amount < 1) {
        throw new Error('Jumlah label harus bilangan bulat, minimal 1.');
    }
};

export const addToPrintSelection = async ({ recipient, sender, amount }) => {
    checkAmount(amount);

    const { id, name, phone = '', address = '' } = recipient;
    await addDoc(collection(db, 'terpilih'), {
        key: Date.now(),
        jumlah: amount,
        alamatId: id,
        penerima: { nama: name, hp: phone, alamat: address },
        pengirim: toFirestoreSender(sender),
    });
};

export const updatePrintItem = async (id, { sender, amount }) => {
    checkAmount(amount);
    await updateDoc(doc(db, 'terpilih', id), { pengirim: toFirestoreSender(sender), jumlah: amount });
};

// Adds to the saved amount, so labels added by two admins at the same time all count.
// shortcut: two admins lowering 2 at the same moment leave 0, which prints nothing and can be
// raised again; use a transaction if that ever matters, but those do not work offline.
export const changeAmount = (id, by) => updateDoc(doc(db, 'terpilih', id), { jumlah: increment(by) });

export const removeFromPrintSelection = (id) => deleteDoc(doc(db, 'terpilih', id));

// Removes only the given items, so one that another admin adds meanwhile stays.
export const clearPrintSelection = (items) => {
    const batch = writeBatch(db);
    items.forEach(({ id }) => batch.delete(doc(db, 'terpilih', id)));
    return batch.commit();
};

// A customer with several senders has several items, but counts once.
export const countCustomers = (items) =>
    new Set(items.map(({ recipient: { name, phone, address } }) => `${name}\n${phone}\n${address}`)).size;

// One entry per label to print. Rows saved before amounts were checked can hold
// a blank, negative or fractional amount; Array.from accepts those without throwing.
export const toLabels = (items) =>
    items.flatMap(item => Array.from({ length: item.amount ?? 1 }, () => item));

export const downloadPdf = async () => {
    const token = await getToken();
    const response = await fetch(`${import.meta.env.VITE_FIREBASE_FUNCTIONS_BASE_URL}/generatePdf`, {
        headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
        throw new Error(`PDF request failed with status ${response.status}`);
    }

    const filename = response.headers
        .get('Content-Disposition')
        .split(';')
        .map(part => part.trim())
        .find(part => part.startsWith('filename='))
        .split('=')[1];

    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
};
