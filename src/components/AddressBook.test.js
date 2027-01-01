import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import AddressBook from './AddressBook.svelte';

const { mockAddresses, mockSelection, list, printSelectionStore } = vi.hoisted(() => {
    const createStore = (initial) => {
        let value = initial;
        const subscribers = new Set();
        return {
            subscribe: (run) => {
                run(value);
                subscribers.add(run);
                return () => subscribers.delete(run);
            },
            set: (next) => {
                value = next;
                subscribers.forEach(run => run(value));
            },
        };
    };
    const selection = [
        { id: 'p1', alamatId: 'a1', jumlah: 2, penerima: { nama: 'Budi Utama', hp: '0812-0000-0000', alamat: 'Jl. Melati No. 1' }, pengirim: { nama: 'Pempek Zaskia' } },
        { id: 'p2', alamatId: 'a1', jumlah: 3, penerima: { nama: 'Budi Utama', hp: '0812-0000-0000', alamat: 'Jl. Melati No. 1' }, pengirim: { nama: 'Toko Lain' } },
        // Legacy item without alamatId matched by details.
        { id: 'p3', jumlah: 1, penerima: { nama: 'Pelanggan 2', hp: '0812-0000-0001', alamat: 'Jl. Melati No. 2' }, pengirim: { nama: 'Pempek Zaskia' } },
    ];
    return {
        mockAddresses: Array.from({ length: 95 }, (_, i) => ({
            id: `a${i + 1}`,
            key: 95 - i,
            nama: i === 0 ? 'Budi Utama' : i === 90 ? 'Zara Khusus' : `Pelanggan ${i + 1}`,
            hp: `0812-0000-${String(i).padStart(4, '0')}`,
            alamat: `Jl. Melati No. ${i + 1}`,
        })),
        mockSelection: selection,
        list: (items) => createStore({ loading: false, failed: false, offline: false, items }),
        printSelectionStore: createStore({ loading: false, failed: false, offline: false, items: selection }),
    };
});

vi.mock('../database/session', () => ({ logOut: vi.fn() }));
vi.mock('../database/addressBook', () => ({
    addressBook: list(mockAddresses),
    searchAddresses: (addresses, text) => {
        const wanted = text.trim().toLowerCase();
        if (!wanted) return addresses;
        return addresses.filter(a => `${a.nama}\n${a.hp}\n${a.alamat}`.toLowerCase().includes(wanted));
    },
    saveAddress: vi.fn(),
    deleteAddress: vi.fn(),
}));
vi.mock('../database/printSelection', () => ({
    printSelection: printSelectionStore,
    isFor: (item, customer) => item.alamatId
        ? item.alamatId === customer.id
        : ['nama', 'hp', 'alamat'].every(field => item.penerima[field] === customer[field]),
    toLabels: (items) => items.flatMap(item => Array.from({ length: item.jumlah ?? 1 }, () => item)),
    addToPrintSelection: vi.fn(),
    removeFromPrintSelection: vi.fn(),
    clearPrintSelection: vi.fn(),
    countCustomers: (items) => items.length,
    downloadPdf: vi.fn(),
}));

const OriginalIntersectionObserver = globalThis.IntersectionObserver;
let sentinelCallback;
let page;

beforeEach(() => {
    vi.useFakeTimers();
    printSelectionStore.set({ loading: false, failed: false, offline: false, items: mockSelection });
    sentinelCallback = null;
    globalThis.IntersectionObserver = class {
        constructor(callback) {
            this.callback = callback;
        }
        observe(node) {
            if (node.classList?.contains('sentinel')) {
                sentinelCallback = this.callback;
            }
        }
        unobserve() {}
        disconnect() {}
    };
    page = mount(AddressBook, { target: document.body });
    flushSync();
});

afterEach(async () => {
    await unmount(page);
    globalThis.IntersectionObserver = OriginalIntersectionObserver;
    vi.useRealTimers();
});

const cards = () => document.querySelectorAll('main .card');
const sentinel = () => document.querySelector('main .sentinel');
const foundText = () => document.querySelector('main .found').textContent;

test('renders 40 cards initially, appends 40 per intersection, and hides sentinel at the end', () => {
    expect(cards()).toHaveLength(40);
    expect(foundText()).toBe('95 pelanggan');
    expect(sentinel()).not.toBeNull();

    sentinelCallback([{ isIntersecting: true }]);
    flushSync();
    expect(cards()).toHaveLength(80);
    expect(sentinel()).not.toBeNull();

    sentinelCallback([{ isIntersecting: true }]);
    flushSync();
    expect(cards()).toHaveLength(95);
    expect(sentinel()).toBeNull();
});

test('debounces search, resets visible count to 40, and clears immediately', () => {
    sentinelCallback([{ isIntersecting: true }]);
    flushSync();
    expect(cards()).toHaveLength(80);

    const input = document.querySelector('input[type="search"]');
    input.value = 'zara';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    // Still showing 80 before debounce elapses.
    expect(foundText()).toBe('95 pelanggan');
    expect(cards()).toHaveLength(80);

    vi.advanceTimersByTime(120);
    flushSync();
    expect(foundText()).toBe('1 dari 95 pelanggan');
    expect(cards()).toHaveLength(1);
    expect(cards()[0].textContent).toContain('Zara Khusus');

    // Clear button resets immediately without waiting for debounce.
    document.querySelector('button[aria-label="Hapus pencarian"]').click();
    flushSync();
    expect(foundText()).toBe('95 pelanggan');
    expect(cards()).toHaveLength(40);
});

test('counts labels accurately for both alamatId and legacy print items', () => {
    expect(cards()[0].textContent).toContain('Di daftar 5');
    expect(cards()[1].textContent).toContain('Di daftar 1');
    expect(cards()[2].textContent).toContain('Tambah print');
    expect(document.querySelector('.dock .primary').getAttribute('aria-label')).toContain('6 label');
});

test('trailing whitespace in search does not reset pagination', () => {
    const input = document.querySelector('input[type="search"]');
    input.value = 'pelanggan';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    vi.advanceTimersByTime(120);
    flushSync();

    sentinelCallback([{ isIntersecting: true }]);
    flushSync();
    expect(cards()).toHaveLength(80);

    input.value = 'pelanggan ';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();
    vi.advanceTimersByTime(120);
    flushSync();
    expect(cards()).toHaveLength(80);
});

test('shows disabled Memuat... button while print selection is loading instead of flashing Tambah print', () => {
    printSelectionStore.set({ loading: true, failed: false, offline: false, items: [] });
    flushSync();

    const firstButton = cards()[0].querySelector('.print');
    expect(firstButton.textContent.trim()).toBe('Memuat...');
    expect(firstButton.disabled).toBe(true);
    expect(firstButton.getAttribute('aria-busy')).toBe('true');
    expect(cards()[0].textContent).not.toContain('Tambah print');

    printSelectionStore.set({ loading: false, failed: false, offline: false, items: mockSelection });
    flushSync();

    expect(cards()[0].textContent).toContain('Di daftar 5');
    expect(cards()[2].textContent).toContain('Tambah print');
});
