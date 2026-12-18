import { flushSync, mount, unmount } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import FormDialog from './FormDialog.svelte';

let dialog;
const open = (onSave) => {
    const onClose = vi.fn();
    dialog = mount(FormDialog, { target: document.body, props: { submitLabel: 'Simpan', onSave, onClose } });
    flushSync();
    return onClose;
};
const submit = () => document.querySelector('form').dispatchEvent(new Event('submit', { cancelable: true }));
const settle = () => new Promise(resolve => setTimeout(resolve));

afterEach(async () => {
    if (dialog) await unmount(dialog);
    dialog = undefined;
});

test('closes only after the save succeeds', async () => {
    let finish;
    const onClose = open(() => new Promise(resolve => finish = resolve));
    submit();
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('.save').disabled).toBe(true);

    finish();
    await settle();
    expect(onClose).toHaveBeenCalledOnce();
});

test('stays open with an error when the save fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onClose = open(async () => { throw new Error('permission-denied'); });
    submit();
    await settle();
    expect(onClose).not.toHaveBeenCalled();
    expect(document.querySelector('[role=alert]').textContent).toContain('Gagal menyimpan');
    expect(document.querySelector('.save').disabled).toBe(false);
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
