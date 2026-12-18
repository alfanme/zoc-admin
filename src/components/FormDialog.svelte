<script>
    import {onDestroy} from 'svelte'
    import {showToast} from './Toasts.svelte'

    export let submitLabel
    export let busyLabel = 'Menyimpan...'
    export let successMessage
    export let errorMessage = 'Gagal menyimpan. Pastikan semua kolom terisi, lalu coba lagi.'
    export let accent = '#4088FF'
    // Runs on submit. The dialog closes when it resolves and shows an error when it rejects.
    export let onSave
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
    style="--accent: {accent}"
>
    <form class="card" on:submit|preventDefault={handleSubmit} on:input={() => isDirty = true}>
        <div class="input-wrapper">
            <slot />
            {#if failed}
                <p role="alert">{errorMessage}</p>
            {:else if warned}
                <p role="alert">Isian belum disimpan. Pilih Batalkan untuk menutup.</p>
            {/if}
        </div>
        <div class="button-wrapper">
            <button type="button" on:click={onClose} class="cancel">{isSaving ? 'Tutup' : 'Batalkan'}</button>
            <button disabled={isSaving} class="save">{isSaving ? busyLabel : submitLabel}</button>
        </div>
    </form>
</dialog>

<style>
    dialog {
        width: 100%;
        height: 100%;
        max-width: none;
        max-height: none;
        border: none;
        color: inherit;
        position: fixed;
        top: 0;
        left: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 50px 0;
        overflow-y: auto;
    }

    .card {
        width: 500px;
        height: fit-content;
        border-radius: 10px;
        background: #fff;
        display: flex;
        flex-direction: column;
    }

    .input-wrapper {
        padding: 50px;
    }

    .card :global(h1) {
        margin-bottom: 25px;
        font-size: 18px;
    }

    .card :global(.field) {
        width: 100%;
        border: 1px solid #ccc;
        outline: none;
        border-radius: 10px;
        padding: 15px;
        line-height: 1.5;
    }

    .card :global(.field:hover) {
        border: 1px solid #eee;
    }

    .card :global(.field:focus) {
        box-shadow: 0 0 0 3px var(--accent);
    }

    .button-wrapper {
        height: 50px;
        display: grid;
        grid-template-columns: 1fr 1.5fr;
    }

    .button-wrapper button {
        width: 100%;
        height: 100%;
        margin: 0;
        border: none;
        border-radius: 0;
        outline: none;
        color: #333;
        background: #eee;
        cursor: pointer;
        transition: all 0.3s ease;
    }

    .button-wrapper button:hover, .button-wrapper button:active {
        color: #fff;
    }

    .button-wrapper button:focus-visible {
        box-shadow: inset 0 0 0 3px #333;
    }

    .button-wrapper .cancel {
        border-bottom-left-radius: 10px;
    }

    .button-wrapper .cancel:hover, .button-wrapper .cancel:active {
        background: red;
    }

    .button-wrapper .save {
        color: #fff;
        background: var(--accent);
        border-bottom-right-radius: 10px;
    }

    @media screen and (max-width: 680px) {
        .card {
            width: calc(100% - 50px);
        }

        .input-wrapper {
            padding: 30px;
        }

        .card :global(h1) {
            font-size: 16px;
        }

        .card :global(.field) {
            padding: 10px;
            font-size: 14px;
            margin-bottom: 10px;
            border-radius: 7.5px;
        }

        .button-wrapper button {
            font-size: 16px;
        }
    }
</style>
