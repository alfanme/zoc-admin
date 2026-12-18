import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { changeAmount } from '../database/printSelection';
import PrintItemCounter from './PrintItemCounter.svelte';

vi.mock('../database/printSelection', () => ({ changeAmount: vi.fn() }));

let counter;
const open = (jumlah) => {
    const item = { id: 'p1', jumlah, penerima: { nama: 'Budi' }, pengirim: { nama: 'Pempek Zaskia' } };
    counter = mount(PrintItemCounter, { target: document.body, props: { item } });
    flushSync();
    return document.querySelectorAll('button');
};
afterEach(() => {
    vi.clearAllMocks();
    return unmount(counter);
});

test('every tap changes the saved amount by one', () => {
    const [less, more] = open(2);
    less.click();
    more.click();
    expect(changeAmount.mock.calls).toEqual([['p1', -1], ['p1', 1]]);
});

test('the last label cannot be taken away', () => {
    const [less] = open(1);
    less.click();
    expect(changeAmount).not.toHaveBeenCalled();
});
