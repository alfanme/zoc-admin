import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { deleteAddress } from '../database/addressBook';
import { removeFromPrintSelection } from '../database/printSelection';
import AddressBook from './AddressBook.svelte';

const { list } = vi.hoisted(() => ({
    list: (items) => ({
        subscribe: (run) => {
            run({ loading: false, failed: false, items });
            return () => {};
        },
    }),
}));
vi.mock('../database/session', () => ({ logOut: vi.fn() }));
vi.mock('../database/addressBook', () => ({
    addressBook: list([
        { id: 'a1', nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' },
        { id: 'a2', nama: 'Siti', hp: '0813', alamat: 'Jl. Melati 2' },
    ]),
    searchAddresses: (items) => items,
    saveAddress: vi.fn(),
    deleteAddress: vi.fn(),
}));
vi.mock('../database/printSelection', () => ({
    printSelection: list([
        { id: 'p1', jumlah: 1, penerima: { nama: 'Budi' }, pengirim: { nama: 'Pempek Zaskia' } },
        { id: 'p2', jumlah: 3, penerima: { nama: 'Siti' }, pengirim: { nama: 'Pempek Zaskia' } },
    ]),
    isFor: (item, customer) => item.penerima.nama === customer.nama,
    toLabels: (items) => items.flatMap(item => Array(item.jumlah).fill(item)),
    addToPrintSelection: vi.fn(),
    removeFromPrintSelection: vi.fn(),
    clearPrintSelection: vi.fn(),
    countCustomers: (items) => items.length,
    downloadPdf: vi.fn(),
}));

const settle = () => new Promise(resolve => setTimeout(resolve));
const dialog = () => document.querySelector('dialog');

let page;
beforeEach(() => {
    vi.resetAllMocks();
    page = mount(AddressBook, { target: document.body });
    flushSync();
});
afterEach(() => unmount(page));

// The delete button on the second card of each list.
const lists = [
    ['address', () => {
        document.querySelectorAll('main .edit')[1].click();
        flushSync();
        return document.querySelector('dialog .soft-danger');
    }, deleteAddress, 'a2'],
    ['print selection', () => document.querySelectorAll('aside .card .soft-danger')[1], removeFromPrintSelection, 'p2'],
];

test.each(lists)('%s: deletes the chosen record only after confirming', async (_, button, remove, id) => {
    button().click();
    flushSync();
    expect(dialog().textContent).toContain('Siti');
    expect(dialog().textContent.includes('3 label tetap tercetak')).toBe(remove === deleteAddress);
    expect(remove).not.toHaveBeenCalled();

    dialog().querySelector('.save').click();
    await settle();
    expect(remove).toHaveBeenCalledExactlyOnceWith(id);
    expect(dialog()).toBeNull();
});

test.each(lists)('%s: cancelling deletes nothing', async (_, button, remove) => {
    const ways = [
        () => dialog().querySelector('.cancel').click(),
        () => dialog().click(),
        () => dialog().dispatchEvent(new Event('cancel', { cancelable: true })),
    ];
    for (const cancel of ways) {
        button().click();
        flushSync();
        cancel();
        await settle();
        expect(dialog()).toBeNull();
    }
    expect(remove).not.toHaveBeenCalled();
});

test.each(lists)('%s: a failed delete shows an error in the dialog', async (_, button, remove) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    remove.mockRejectedValue(new Error('permission-denied'));
    button().click();
    flushSync();
    dialog().querySelector('.save').click();
    await settle();
    expect(dialog().querySelector('[role=alert]').textContent).toContain('Gagal menghapus. Coba lagi.');
});
