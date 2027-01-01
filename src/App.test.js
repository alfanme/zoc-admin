import { flushSync, mount, tick, unmount } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

const { authStore } = vi.hoisted(() => {
    let value;
    const subscribers = new Set();
    return {
        authStore: {
            subscribe(run) {
                run(value);
                subscribers.add(run);
                return () => subscribers.delete(run);
            },
            set(next) {
                value = next;
                subscribers.forEach(run => run(value));
            },
        },
    };
});

vi.mock('./database/session', async () => {
    const actual = await vi.importActual('./database/session');
    return {
        isLogged: authStore,
        redirectFor: actual.redirectFor,
    };
});
vi.mock('./database/firebase', () => ({ auth: {}, db: {} }));
vi.mock('./components/Login.svelte', () => ({ default: () => {} }));
vi.mock('./components/AddressBook.svelte', () => ({ default: () => {} }));
vi.mock('./components/Printable.svelte', () => ({ default: () => {} }));
vi.mock('./components/NotFound.svelte', () => ({ default: () => {} }));
vi.mock('./components/KeepLoaded.svelte', () => ({ default: () => {} }));
vi.mock('./components/LoadingPage.svelte', () => ({ default: () => {} }));
vi.mock('./components/Toasts.svelte', () => ({ default: () => {} }));

import App from './App.svelte';

const navigate = async (hash) => {
    window.location.hash = hash;
    window.dispatchEvent(new Event('hashchange'));
    flushSync();
    await tick();
    await tick();
};

let app;

beforeEach(async () => {
    authStore.set(undefined);
    window.location.hash = '';
    window.dispatchEvent(new Event('hashchange'));
    app = mount(App, { target: document.body });
    flushSync();
    await tick();
});

afterEach(async () => {
    if (app) await unmount(app);
    app = undefined;
    window.location.hash = '';
    window.dispatchEvent(new Event('hashchange'));
});

test('cold load while logged in on /alamat redirects to /addresses', async () => {
    await navigate('#/alamat');
    authStore.set(true);
    flushSync();
    await tick();
    await tick();
    expect(window.location.hash).toBe('#/addresses');
});

test('in-session hash navigation while logged in redirects legacy and login routes', async () => {
    authStore.set(true);
    flushSync();
    await tick();
    await tick();
    expect(window.location.hash).toBe('#/addresses');

    await navigate('#/alamat');
    expect(window.location.hash).toBe('#/addresses');

    await navigate('#/alamat/');
    expect(window.location.hash).toBe('#/addresses');

    await navigate('#/alamat/daftar');
    expect(window.location.hash).toBe('#/addresses/print-list');

    await navigate('#/alamat/daftar/');
    expect(window.location.hash).toBe('#/addresses/print-list');

    await navigate('#/login');
    expect(window.location.hash).toBe('#/addresses');
});

test('in-session hash navigation while logged out redirects protected routes to /login', async () => {
    authStore.set(false);
    flushSync();
    await tick();
    await tick();
    expect(window.location.hash).toBe('#/login');

    await navigate('#/addresses');
    expect(window.location.hash).toBe('#/login');

    await navigate('#/print');
    expect(window.location.hash).toBe('#/login');
});

test('staying on /addresses and /print while logged in does not redirect', async () => {
    authStore.set(true);
    flushSync();
    await tick();
    await tick();

    await navigate('#/addresses');
    expect(window.location.hash).toBe('#/addresses');

    await navigate('#/print');
    expect(window.location.hash).toBe('#/print');
});
