import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { readable } from 'svelte/store';
import { clearAddressCache } from './addressCache';
import { auth } from './firebase';
import { clearPrintSelectionCache } from './printSelectionCache';

// Whether an admin is logged in; undefined until Firebase has checked.
export const isLogged = readable(undefined, set =>
    onAuthStateChanged(auth, user => set(Boolean(user))));

export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password);

const LOGIN_ERRORS = {
    'auth/network-request-failed': 'Tidak ada koneksi. Coba lagi.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
    'auth/user-disabled': 'Akun ini tidak aktif.',
    'auth/invalid-credential': 'Email atau kata sandi salah',
    'auth/invalid-email': 'Email atau kata sandi salah',
    'auth/user-not-found': 'Email atau kata sandi salah',
    'auth/wrong-password': 'Email atau kata sandi salah',
};

export const loginErrorMessage = ({ code }) => LOGIN_ERRORS[code] ?? 'Gagal masuk. Coba lagi.';

export const logOut = async () => {
    await signOut(auth);
    clearAddressCache();
    clearPrintSelectionCache();
};

export const getToken = () => auth.currentUser.getIdToken();

// Where to send someone who is on a page they can't use, or undefined to stay.
export const redirectFor = (isLogged, location) => {
    if (!isLogged) return location === '/login' ? undefined : '/login';
    if (location === '/login' || location === '/' || location === '/alamat' || location === '/alamat/') return '/addresses';
    if (location === '/alamat/daftar' || location === '/alamat/daftar/') return '/addresses/print-list';
    return undefined;
};
