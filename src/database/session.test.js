import { onAuthStateChanged } from 'firebase/auth';
import { expect, test, vi } from 'vitest';
import { isLogged, loginErrorMessage, redirectFor } from './session';

vi.mock('./firebase', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({
    onAuthStateChanged: vi.fn(() => () => {}),
    signInWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
}));

test('login state is unknown until Firebase answers, then follows it', () => {
    const seen = [];
    const unsubscribe = isLogged.subscribe(value => seen.push(value));
    const answer = onAuthStateChanged.mock.calls[0][1];
    answer({ uid: 'a' });
    answer(null);
    expect(seen).toEqual([undefined, true, false]);
    unsubscribe();
});

test.each([
    [false, '/', '/login'],
    [false, '/print', '/login'],
    [false, '/login', undefined],
    [true, '/', '/alamat'],
    [true, '/login', '/alamat'],
    [true, '/alamat', undefined],
    [true, '/print', undefined],
])('logged in: %s, on %s, goes to %s', (logged, location, target) => {
    expect(redirectFor(logged, location)).toBe(target);
});

test.each([
    ['auth/wrong-password', 'Email atau kata sandi salah'],
    ['auth/network-request-failed', 'Tidak ada koneksi. Coba lagi.'],
    ['auth/something-new', 'Gagal masuk. Coba lagi.'],
])('the login error %s is explained as "%s"', (code, message) => {
    expect(loginErrorMessage({ code })).toBe(message);
});
