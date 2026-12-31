import { addDoc, collection, deleteDoc, doc, increment, orderBy, query, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { liveList } from './liveList';
import { readPrintSelectionCache, writePrintSelectionCache } from './printSelectionCache';
import { getToken } from './session';

// The addresses chosen for printing, in the order they were chosen.
export const printSelection = liveList(
    query(collection(db, 'terpilih'), orderBy('key')),
    { readCache: readPrintSelectionCache, writeCache: writePrintSelectionCache },
);

// Whether a print list item is for this customer. Items saved before they held the
// customer's id are matched by their details.
export const isFor = (item, customer) => item.alamatId
    ? item.alamatId === customer.id
    : ['nama', 'hp', 'alamat'].every(field => item.penerima[field] === customer[field]);

const checkAmount = (jumlah) => {
    if (!Number.isInteger(jumlah) || jumlah < 1) {
        throw new Error('Jumlah label harus bilangan bulat, minimal 1.');
    }
};

export const addToPrintSelection = async ({ penerima, pengirim, jumlah }) => {
    checkAmount(jumlah);

    const { id, nama, hp = '', alamat = '' } = penerima;
    await addDoc(collection(db, 'terpilih'), {
        key: Date.now(),
        jumlah,
        alamatId: id,
        penerima: { nama, hp, alamat },
        pengirim,
    });
};

export const updatePrintItem = async (id, { pengirim, jumlah }) => {
    checkAmount(jumlah);
    await updateDoc(doc(db, 'terpilih', id), { pengirim, jumlah });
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
    new Set(items.map(({ penerima: { nama, hp, alamat } }) => `${nama}\n${hp}\n${alamat}`)).size;

// One entry per label to print. Rows saved before amounts were checked can hold
// a blank, negative or fractional amount; Array.from accepts those without throwing.
export const toLabels = (items) =>
    items.flatMap(item => Array.from({ length: item.jumlah ?? 1 }, () => item));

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
