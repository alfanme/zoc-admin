import { mount, unmount } from 'svelte';
import { expect, test } from 'vitest';
import CardPrintable from './CardPrintable.svelte';

test('a label shows the recipient and the sender', () => {
    const card = mount(CardPrintable, {
        target: document.body,
        props: {
            tintColor: '#000',
            data: {
                penerima: { nama: 'Budi', hp: '0812', alamat: 'Jl. Mawar 1' },
                pengirim: { nama: 'Pempek Zaskia', hp: 'WA: 0857', keterangan: 'IG: @pempekzaskia' },
            },
        },
    });

    const lines = [...document.querySelectorAll('p')].map(p => p.textContent);
    expect(lines).toEqual([
        'PENERIMA', 'Budi', 'Hp. 0812', 'Jl. Mawar 1',
        'PENGIRIM', 'Pempek Zaskia', 'WA: 0857', 'IG: @pempekzaskia',
    ]);

    unmount(card);
});
