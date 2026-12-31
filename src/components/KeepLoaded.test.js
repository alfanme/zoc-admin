import { onSnapshot } from 'firebase/firestore';
import { flushSync, mount, unmount } from 'svelte';
import { expect, test, vi } from 'vitest';
import { addressBook } from '../database/addressBook';
import { printSelection } from '../database/printSelection';
import KeepLoaded from './KeepLoaded.svelte';

vi.mock('../database/firebase', () => ({ db: {} }));
vi.mock('../database/session', () => ({}));
vi.mock('../database/addressCache', () => ({
    readAddressCache: () => ({
        version: 1,
        cursor: { seconds: 0, nanoseconds: 0 },
        fullSyncAt: Date.now(),
        items: [],
    }),
    writeAddressCache: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    getDocsFromServer: vi.fn(),
    onSnapshot: vi.fn(),
    orderBy: vi.fn(),
    query: vi.fn(),
    Timestamp: class { constructor(seconds, nanoseconds) { this.seconds = seconds; this.nanoseconds = nanoseconds; } },
    where: vi.fn(),
}));

test('leaving and reopening a page does not load the address book or print list again', async () => {
    const stopAddressBook = vi.fn();
    const stopPrintSelection = vi.fn();
    onSnapshot
        .mockReturnValueOnce(stopAddressBook)
        .mockReturnValueOnce(stopPrintSelection);
    const keepLoaded = mount(KeepLoaded, { target: document.body });
    flushSync();

    const visitPages = () => {
        addressBook.subscribe(() => {})();
        printSelection.subscribe(() => {})();
    };
    visitPages();
    visitPages();
    expect(onSnapshot).toHaveBeenCalledTimes(2);
    expect(stopAddressBook).not.toHaveBeenCalled();
    expect(stopPrintSelection).not.toHaveBeenCalled();

    await unmount(keepLoaded);
    expect(stopAddressBook).toHaveBeenCalledOnce();
    expect(stopPrintSelection).toHaveBeenCalledOnce();
});
