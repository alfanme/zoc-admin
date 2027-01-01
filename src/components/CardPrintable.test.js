import { mount, unmount } from 'svelte';
import { expect, test } from 'vitest';
import CardPrintable from './CardPrintable.svelte';

test('a label shows the recipient and the sender', () => {
    const card = mount(CardPrintable, {
        target: document.body,
        props: {
            tintColor: '#000',
            data: {
                recipient: { name: 'Budi', phone: '0812', address: 'Jl. Mawar 1' },
                sender: { name: 'Pempek Zaskia', phone: 'WA: 0857', details: 'IG: @pempekzaskia' },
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
