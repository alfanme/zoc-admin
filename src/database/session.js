import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { readable } from 'svelte/store';
import { auth } from './firebase';

// Whether an admin is logged in; undefined until Firebase has checked.
export const isLogged = readable(undefined, set =>
    onAuthStateChanged(auth, user => set(Boolean(user))));

export const logIn = (email, password) => signInWithEmailAndPassword(auth, email, password);

export const logOut = () => signOut(auth);

export const getToken = () => auth.currentUser.getIdToken();

// Where to send someone who is on a page they can't use, or undefined to stay.
export const redirectFor = (isLogged, location) => {
    if (!isLogged) return location === '/login' ? undefined : '/login';
    return location === '/login' || location === '/' ? '/alamat' : undefined;
};
