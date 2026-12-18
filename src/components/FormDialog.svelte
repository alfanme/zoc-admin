<script>
    import {onDestroy} from 'svelte'
    import Notice from './Notice.svelte'
    import {raiseToasts, showToast} from './Toasts.svelte'

    // Leave it out for a dialog with nothing to save.
    export let submitLabel = undefined
    export let busyLabel = 'Menyimpan...'
    export let successMessage = undefined
    export let errorMessage = 'Gagal menyimpan. Pastikan semua kolom terisi, lalu coba lagi.'
    // For a dialog that deletes something.
    export let danger = false
    // Runs on submit. The dialog closes when it resolves and shows an error when it rejects.
    export let onSave = undefined
    export let onClose

    let isSaving = false
    let failed = false

    // Whether something was typed or chosen, and whether the user was told it would be lost.
    let isDirty = false
    let warned = false

    // Clicking outside, Escape and the Android back button are easy to hit by accident.
    const closeUnlessTyped = () => {
        if (isDirty && !isSaving) warned = true
        else onClose()
    }

    const handleKeydown = (event) => {
        // Chrome closes a dialog on the second Escape without asking; stopping the key prevents that.
        if (event.key !== 'Escape') return
        event.preventDefault()
        closeUnlessTyped()
    }

    // Closing the dialog does not stop a save that is still waiting for a connection,
    // so a late save must not close whichever dialog is open by then.
    let isOpen = true
    onDestroy(() => isOpen = false)

    const handleSubmit = async () => {
        isSaving = true
        failed = false
        warned = false
        try {
            await onSave()
            showToast('success', successMessage)
            if (isOpen) onClose()
        } catch (error) {
            console.error(error)
            failed = true
            if (!isOpen) showToast('error', errorMessage)
        }
        isSaving = false
    }

    const modal = (node) => {
        // Removing an open dialog does not give focus back to the button that opened it.
        const opener = document.activeElement
        node.showModal()
        raiseToasts()
        return {destroy: () => opener.focus()}
    }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<dialog
    use:modal
    on:keydown={handleKeydown}
    on:cancel|preventDefault={closeUnlessTyped}
    on:close={onClose}
    on:click|self={closeUnlessTyped}
>
    <form class="card" on:submit|preventDefault={handleSubmit} on:input={() => isDirty = true}>
        <div class="input-wrapper">
            <slot />
            {#if failed}
                <Notice kind="stop" title={errorMessage} alert />
            {:else if warned}
                <Notice kind="stop" title="Isian belum disimpan." alert>Pilih Batalkan untuk menutup.</Notice>
            {/if}
        </div>
        <div class="button-wrapper" class:only={!submitLabel}>
            <button type="button" on:click={onClose} class="button cancel" class:plain={!submitLabel}>
                {isSaving || !submitLabel ? 'Tutup' : 'Batalkan'}
            </button>
            {#if submitLabel}
                <button disabled={isSaving} class="button save" class:primary={!danger} class:danger>{isSaving ? busyLabel : submitLabel}</button>
            {/if}
        </div>
        <slot name="footer" />
    </form>
</dialog>

<style>
    dialog {
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        padding: 16px;
        border: none;
        display: flex;
        color: inherit;
        background: rgba(0, 0, 0, 0.6);
        overflow-y: auto;
    }

    .card {
        width: 100%;
        max-width: 460px;
        margin: auto;
        padding: 22px 20px 20px;
        border-radius: 12px;
        display: grid;
        gap: 16px;
        background: #fff;
    }

    .input-wrapper {
        min-width: 0;
        display: grid;
        gap: 16px;
        overflow-wrap: anywhere;
    }

    .button-wrapper {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
    }

    .only {
        grid-template-columns: 1fr;
    }
</style>
