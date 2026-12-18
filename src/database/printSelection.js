import { addDoc, collection, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { db } from './firebase';
import { liveList } from './liveList';
import { getToken } from './session';

// The addresses chosen for printing, in the order they were chosen.
export const printSelection = liveList(query(collection(db, 'terpilih'), orderBy('key')));

export const addToPrintSelection = async ({ penerima, pengirim, jumlah }) => {
    if (!Number.isInteger(jumlah) || jumlah < 1) {
        throw new Error('Jumlah alamat harus bilangan bulat, minimal 1.');
    }

    const { nama, hp = '', alamat = '' } = penerima;
    await addDoc(collection(db, 'terpilih'), {
        key: Date.now(),
        jumlah,
        penerima: { nama, hp, alamat },
        pengirim,
    });
};

export const removeFromPrintSelection = (id) => deleteDoc(doc(db, 'terpilih', id));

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
