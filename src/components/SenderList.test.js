import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { printSelection, removeFromPrintSelection } from '../database/printSelection';
import SenderList from './SenderList.svelte';

vi.mock('../database/printSelection', async () => ({
    printSelection: (await import('svelte/store')).writable(),
    isFor: (item, customer) => item.addressId === customer.id,
    toLabels: (items) => items.flatMap(item => Array(item.amount).fill(item)),
    addToPrintSelection: vi.fn(),
    removeFromPrintSelection: vi.fn(),
}));

const address = { id: 'a1', name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' };
const item = (id, addressId, senderName, amount) => ({ id, addressId, amount, recipient: address, sender: { name: senderName } });
const own = [item('p1', 'a1', 'Pempek Zaskia', 2), item('p2', 'a1', 'Toko Melati', 1)];
const show = (items) => {
    printSelection.set({ loading: false, failed: false, offline: false, items });
    flushSync();
};
const settle = () => new Promise(resolve => setTimeout(resolve));
const dialog = () => document.querySelector('dialog');
const click = (text) => {
    [...document.querySelectorAll('button')].find(b => b.textContent.includes(text)).click();
    flushSync();
};

let list, onClose;
beforeEach(() => {
    show([...own, item('p3', 'a2', 'Toko Lain', 5)]);
    onClose = vi.fn();
    list = mount(SenderList, { target: document.body, props: { address, onClose } });
    flushSync();
});
afterEach(() => unmount(list));

test('shows only this customer\'s senders and the total', () => {
    expect(dialog().textContent).toContain('3 label');
    expect([...dialog().querySelectorAll('.sender .name')].map(p => p.textContent)).toEqual(['Pempek Zaskia', 'Toko Melati']);
});

test('another sender can be added, and cancelling returns to the list', () => {
    click('Tambah pengirim lain');
    expect(dialog().textContent).toContain('Nama pengirim');
    click('Batalkan');
    expect(dialog().textContent).toContain('Di daftar print');
    expect(onClose).not.toHaveBeenCalled();
});

test('it closes by itself only after the last sender is gone', async () => {
    for (const left of [[own[1]], []]) {
        expect(onClose).not.toHaveBeenCalled();
        click('Hapus');
        removeFromPrintSelection.mockImplementation(async () => show(left));
        document.querySelector('.save').click();
        await settle();
    }
    expect(onClose).toHaveBeenCalledOnce();
});
