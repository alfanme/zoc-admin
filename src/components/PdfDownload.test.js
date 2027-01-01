import { flushSync, mount, unmount } from 'svelte';
import { toast } from 'svelte-sonner';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { downloadPdf } from '../database/printSelection';
import AddressBook from './AddressBook.svelte';

const { list } = vi.hoisted(() => ({
    list: (items) => ({
        subscribe: (run) => {
            run({ loading: false, failed: false, offline: false, items });
            return () => {};
        },
    }),
}));
vi.mock('svelte-sonner', () => ({
    toast: { success: vi.fn(), error: vi.fn(), dismiss: vi.fn() },
    Toaster: () => {},
}));
vi.mock('../database/session', () => ({ logOut: vi.fn() }));
vi.mock('../database/addressBook', () => ({ addressBook: list([]), searchAddresses: (items) => items }));
vi.mock('../database/printSelection', () => ({
    printSelection: list([{ id: 'p1', jumlah: 1, penerima: { nama: 'Budi' }, pengirim: { nama: 'Pempek Zaskia' } }]),
    isFor: () => false,
    toLabels: (items) => items,
    clearPrintSelection: vi.fn(),
    countCustomers: (items) => items.length,
    downloadPdf: vi.fn(),
}));

const settle = () => new Promise(resolve => setTimeout(resolve));
const button = (text) => [...document.querySelectorAll('button')].find(b => b.textContent.includes(text));

let page;
beforeEach(() => {
    vi.resetAllMocks();
    page = mount(AddressBook, { target: document.body });
    flushSync();
});
afterEach(() => unmount(page));

test('the button is busy until the PDF is ready, then a toast says so', async () => {
    let finish;
    downloadPdf.mockReturnValue(new Promise(resolve => finish = resolve));
    button('Label 76 mm').click();
    await settle();
    expect(button('Membuat PDF...').disabled).toBe(true);
    expect(toast.success).not.toHaveBeenCalled();

    finish();
    await settle();
    expect(button('Label 76 mm').disabled).toBe(false);
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('PDF label siap');
});

test('a failed PDF shows an error toast and can be tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    downloadPdf.mockRejectedValue(new Error('500'));
    button('Label 76 mm').click();
    await settle();
    expect(toast.error.mock.calls[0][0]).toContain('PDF gagal dibuat');
    expect(toast.success).not.toHaveBeenCalled();
    expect(button('Label 76 mm').disabled).toBe(false);
});
