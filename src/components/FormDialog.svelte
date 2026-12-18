<script>
    import {onDestroy} from 'svelte'

    export let submitLabel
    export let accent = '#4088FF'
    // Runs on submit. The dialog closes when it resolves and shows an error when it rejects.
    export let onSave
    export let onClose

    let isSaving = false
    let failed = false

    // Closing the dialog does not stop a save that is still waiting for a connection,
    // so a late save must not close whichever dialog is open by then.
    let isOpen = true
    onDestroy(() => isOpen = false)

    const handleSubmit = async () => {
        isSaving = true
        failed = false
        try {
            await onSave()
            if (isOpen) onClose()
        } catch (error) {
            console.error(error)
            failed = true
        }
        isSaving = false
    }
</script>

<section on:click|self={onClose} style="--accent: {accent}">
    <form class="card" on:submit|preventDefault={handleSubmit}>
        <div class="input-wrapper">
            <slot />
            {#if failed}
                <p role="alert">Gagal menyimpan. Pastikan semua kolom terisi, lalu coba lagi.</p>
            {/if}
        </div>
        <div class="button-wrapper">
            <button type="button" on:click={onClose} class="cancel">{isSaving ? 'Tutup' : 'Batalkan'}</button>
            <button disabled={isSaving} class="save">{isSaving ? 'Menyimpan...' : submitLabel}</button>
        </div>
    </form>
</section>

<style>
    section {
        width: 100%;
        height: 100%;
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
