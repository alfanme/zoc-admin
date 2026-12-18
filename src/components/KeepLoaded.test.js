import { onSnapshot } from 'firebase/firestore';
import { flushSync, mount, unmount } from 'svelte';
import { expect, test, vi } from 'vitest';
import { addressBook } from '../database/addressBook';
import KeepLoaded from './KeepLoaded.svelte';

vi.mock('../database/firebase', () => ({ db: {} }));
vi.mock('../database/session', () => ({}));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
}));

test('leaving and reopening a page does not load the address book again', async () => {
    const stopListening = vi.fn();
    onSnapshot.mockReturnValue(stopListening);
    const keepLoaded = mount(KeepLoaded, { target: document.body });
    flushSync();

    const visitPage = () => addressBook.subscribe(() => {})();
    visitPage();
    visitPage();
    expect(onSnapshot).toHaveBeenCalledOnce();
    expect(stopListening).not.toHaveBeenCalled();

    await unmount(keepLoaded);
    expect(stopListening).toHaveBeenCalledOnce();
});
