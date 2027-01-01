import { onAuthStateChanged, signOut } from 'firebase/auth';
import { beforeEach, expect, test, vi } from 'vitest';
import { clearAddressCache } from './addressCache';
import { clearPrintSelectionCache } from './printSelectionCache';
import { isLogged, loginErrorMessage, logOut, redirectFor } from './session';

vi.mock('./firebase', () => ({ auth: {} }));
vi.mock('./addressCache', () => ({ clearAddressCache: vi.fn() }));
vi.mock('./printSelectionCache', () => ({ clearPrintSelectionCache: vi.fn() }));
vi.mock('firebase/auth', () => ({
    onAuthStateChanged: vi.fn(() => () => {}),
    signInWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
}));

beforeEach(() => vi.clearAllMocks());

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
    [false, '/alamat', '/login'],
    [false, '/print', '/login'],
    [false, '/login', undefined],
    [true, '/', '/addresses'],
    [true, '/login', '/addresses'],
    [true, '/alamat', '/addresses'],
    [true, '/alamat/', '/addresses'],
    [true, '/alamat/daftar', '/addresses/print-list'],
    [true, '/alamat/daftar/', '/addresses/print-list'],
    [true, '/addresses', undefined],
    [true, '/addresses/print-list', undefined],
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

test('logging out clears both caches after signOut resolves', async () => {
    signOut.mockResolvedValueOnce();
    await logOut();
    expect(signOut).toHaveBeenCalledOnce();
    expect(clearAddressCache).toHaveBeenCalledOnce();
    expect(clearPrintSelectionCache).toHaveBeenCalledOnce();
});

test('a failed logout keeps both caches', async () => {
    signOut.mockRejectedValueOnce(new Error('auth/network-request-failed'));
    await expect(logOut()).rejects.toThrow('auth/network-request-failed');
    expect(clearAddressCache).not.toHaveBeenCalled();
    expect(clearPrintSelectionCache).not.toHaveBeenCalled();
});
