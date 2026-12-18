import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { addToPrintSelection } from '../database/printSelection';
import SenderForm from './SenderForm.svelte';

vi.mock('../database/printSelection', () => ({ addToPrintSelection: vi.fn() }));

const address = { id: 'a1', nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' };
const settle = () => new Promise(resolve => setTimeout(resolve));
const type = (placeholder, text) => {
    const field = document.querySelector(`[placeholder="${placeholder}"]`);
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
};

let form;
const open = () => {
    form = mount(SenderForm, { target: document.body, props: { address, onClose: vi.fn() } });
    flushSync();
};
afterEach(() => unmount(form));

test('a label is from Pempek Zaskia unless another sender is chosen', async () => {
    open();
    document.querySelector('.save').click();
    await settle();
    expect(addToPrintSelection).toHaveBeenLastCalledWith({
        penerima: address,
        pengirim: expect.objectContaining({ nama: 'Pempek Zaskia' }),
        jumlah: 1,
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
        penerima: address,
        pengirim: { nama: 'Toko Melati', hp: 'HP. 0813', keterangan: '' },
        jumlah: 2,
    });
});
