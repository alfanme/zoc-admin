import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { addToPrintSelection, updatePrintItem } from '../database/printSelection';
import SenderForm from './SenderForm.svelte';

vi.mock('../database/printSelection', () => ({ addToPrintSelection: vi.fn(), updatePrintItem: vi.fn() }));

const address = { id: 'a1', name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' };
const settle = () => new Promise(resolve => setTimeout(resolve));
const type = (placeholder, text) => {
    const field = document.querySelector(`[placeholder="${placeholder}"]`);
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
};

let form;
const open = (props = { address }) => {
    form = mount(SenderForm, { target: document.body, props: { ...props, onClose: vi.fn() } });
    flushSync();
};
afterEach(() => unmount(form));

test('a label is from Pempek Zaskia unless another sender is chosen', async () => {
    open();
    document.querySelector('.save').click();
    await settle();
    expect(addToPrintSelection).toHaveBeenLastCalledWith({
        recipient: address,
        sender: expect.objectContaining({ name: 'Pempek Zaskia' }),
        amount: 1,
    });
});

test('another sender is typed in, and its phone number is marked as one', async () => {
    open();
    document.querySelectorAll('[type=radio]')[1].click();
    flushSync();
    type('Contoh: Toko Melati', 'Toko Melati');
    type('Contoh: 0812-3456-7890', '0813');
    const less = document.querySelector('[aria-label="Kurangi"]');
    expect(less.getAttribute('aria-disabled')).toBe('true');
    less.click();
    document.querySelector('[aria-label="Tambah jumlah"]').click();
    flushSync();
    expect(less.getAttribute('aria-disabled')).toBe('false');
    document.querySelector('.save').click();
    await settle();
    expect(addToPrintSelection).toHaveBeenLastCalledWith({
        recipient: address,
        sender: { name: 'Toko Melati', phone: 'HP. 0813', details: '' },
        amount: 2,
    });
});

test('an item opens as it was saved, and saving it unchanged changes nothing', async () => {
    const { id, ...recipient } = address;
    const custom = { sender: { name: 'Toko Melati', phone: 'HP. 0813', details: '' }, amount: 3 };
    open({ item: { id: 'p1', recipient, ...custom } });
    expect(document.querySelector('[placeholder="Contoh: 0812-3456-7890"]').value).toBe('0813');
    document.querySelector('.save').click();
    await settle();
    expect(updatePrintItem).toHaveBeenLastCalledWith('p1', custom);
});

test('editing a default-sender item keeps default sender or switches to a custom sender', async () => {
    const { id, ...recipient } = address;
    const defaultSender = { name: 'Pempek Zaskia', phone: 'WA: +62 857-5872-1955', details: 'IG: @pempekzaskia' };
    open({ item: { id: 'p2', recipient, sender: defaultSender, amount: 2 } });

    const radios = document.querySelectorAll('[type=radio]');
    expect(radios[0].checked).toBe(true);
    document.querySelector('.save').click();
    await settle();
    expect(updatePrintItem).toHaveBeenLastCalledWith('p2', { sender: defaultSender, amount: 2 });

    radios[1].click();
    flushSync();
    type('Contoh: Toko Melati', 'Toko Baru');
    document.querySelector('.save').click();
    await settle();
    expect(updatePrintItem).toHaveBeenLastCalledWith('p2', {
        sender: { name: 'Toko Baru', phone: '', details: '' },
        amount: 2,
    });
});
