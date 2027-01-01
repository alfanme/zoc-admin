import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { saveAddress } from '../database/addressBook';
import AddressForm from './AddressForm.svelte';

vi.mock('../database/addressBook', () => ({ saveAddress: vi.fn() }));

const settle = () => new Promise(resolve => setTimeout(resolve));
const type = (placeholder, text) => {
    const field = document.querySelector(`[placeholder="${placeholder}"]`);
    field.value = text;
    field.dispatchEvent(new Event('input', { bubbles: true }));
};

let form;
const open = (props = {}) => {
    form = mount(AddressForm, { target: document.body, props: { onClose: vi.fn(), ...props } });
    flushSync();
};

beforeEach(() => vi.clearAllMocks());
afterEach(() => unmount(form));

test('adding a new customer submits English address fields to saveAddress', async () => {
    open();
    type('Contoh: Budi Santoso', 'Budi Santoso');
    type('Contoh: 0812-3456-7890', '0812-3456-7890');
    type('Contoh: Jl. Merdeka No. 12, RT 01/RW 02, Bukit Kecil, Palembang 30135', 'Jl. Mawar 1');
    document.querySelector('.save').click();
    await settle();

    expect(saveAddress).toHaveBeenCalledExactlyOnceWith({
        name: 'Budi Santoso',
        phone: '0812-3456-7890',
        address: 'Jl. Mawar 1',
    });
});

test('editing an existing customer with missing legacy fields pre-fills safely and submits id', async () => {
    open({ address: { id: 'a1', name: 'Siti' } });
    expect(document.querySelector('[placeholder="Contoh: Budi Santoso"]').value).toBe('Siti');
    expect(document.querySelector('[placeholder="Contoh: 0812-3456-7890"]').value).toBe('');
    expect(document.querySelector('textarea').value).toBe('');

    type('Contoh: 0812-3456-7890', '0813');
    type('Contoh: Jl. Merdeka No. 12, RT 01/RW 02, Bukit Kecil, Palembang 30135', 'Jl. Melati 2');
    document.querySelector('.save').click();
    await settle();

    expect(saveAddress).toHaveBeenCalledExactlyOnceWith({
        id: 'a1',
        name: 'Siti',
        phone: '0813',
        address: 'Jl. Melati 2',
    });
});
