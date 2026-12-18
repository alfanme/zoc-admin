import { onAuthStateChanged } from 'firebase/auth';
import { expect, test, vi } from 'vitest';
import { isLogged, redirectFor } from './session';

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
