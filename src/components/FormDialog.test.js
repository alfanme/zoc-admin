import { flushSync, mount, unmount } from 'svelte';
import { toast } from 'svelte-sonner';
import { afterEach, expect, test, vi } from 'vitest';
import FormDialog from './FormDialog.svelte';

vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() }, Toaster: () => {} }));

let dialog;
const open = (onSave) => {
    const onClose = vi.fn();
    dialog = mount(FormDialog, { target: document.body, props: { submitLabel: 'Simpan', successMessage: 'Tersimpan', onSave, onClose } });
    flushSync();
    return onClose;
};
const submit = () => document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
const settle = () => new Promise(resolve => setTimeout(resolve));

afterEach(async () => {
    if (dialog) await unmount(dialog);
    dialog = undefined;
    vi.clearAllMocks();
});

test('closes only after the save succeeds', async () => {
    let finish;
    const onClose = open(() => new Promise(resolve => finish = resolve));
    submit();
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
    expect(document.querySelector('.save').disabled).toBe(true);

    finish();
    await settle();
    expect(onClose).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledExactlyOnceWith('Tersimpan');
});

test('stays open with an error when the save fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onClose = open(async () => { throw new Error('permission-denied'); });
    submit();
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('[role=alert]').textContent).toContain('Gagal menyimpan');
    expect(document.querySelector('.save').disabled).toBe(false);
    expect(toast.error).not.toHaveBeenCalled();
});

test('a save that finishes after the dialog was closed does not close another one', async () => {
    let finish;
    const onClose = open(() => new Promise(resolve => finish = resolve));
    submit();
    await settle();
    await unmount(dialog);
    dialog = undefined;

    finish();
    await settle();
    expect(onClose).not.toHaveBeenCalled();
});

test('a save that fails after the dialog was closed shows an error toast', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail;
    open(() => new Promise((_, reject) => fail = reject));
    submit();
    await settle();
    await unmount(dialog);
    dialog = undefined;

    fail(new Error('permission-denied'));
    await settle();
    expect(toast.error).toHaveBeenCalledOnce();
    expect(toast.success).not.toHaveBeenCalled();
});

const ways = [
    ['clicking outside', dialog => dialog.click()],
    ['Escape', dialog => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))],
    ['the back button', dialog => dialog.dispatchEvent(new Event('cancel', { cancelable: true }))],
];

test.each(ways)('%s closes an untouched form', (_, leave) => {
    const onClose = open(vi.fn());
    leave(document.querySelector('dialog'));
    expect(onClose).toHaveBeenCalledOnce();
});

test.each(ways)('%s keeps a form with typed text open and says why', (_, leave) => {
    const onClose = open(vi.fn());
    document.querySelector('form').dispatchEvent(new Event('input'));
    leave(document.querySelector('dialog'));
    flushSync();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('[role=alert]').textContent).toContain('belum disimpan');

    document.querySelector('.cancel').click();
    expect(onClose).toHaveBeenCalledOnce();
});
