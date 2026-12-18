<script>
    import {changeAmount} from '../database/printSelection'
    import Icon from './Icon.svelte'
    import {showToast} from './Toasts.svelte'

    export let item

    // It stops at 1, so only "Hapus" can take someone off the list.
    $: isLowest = item.jumlah <= 1

    const change = async (by) => {
        try {
            await changeAmount(item.id, by)
        } catch (error) {
            console.error(error)
            showToast('error', 'Jumlah label gagal disimpan. Coba lagi.')
        }
    }
</script>

<div role="group" aria-label="Jumlah label {item.penerima.nama}, pengirim {item.pengirim.nama}">
    <!-- Not "disabled": that would drop keyboard focus when the count reaches 1. -->
    <button type="button" class="button" aria-label="Kurangi label" aria-disabled={isLowest} on:click={() => isLowest || change(-1)}>
        <Icon name="minus" />
    </button>
    <p role="status">{item.jumlah}<span> label</span></p>
    <button type="button" class="button" aria-label="Tambah label" on:click={() => change(1)}>
        <Icon name="plus" />
    </button>
</div>

<style>
    div {
        flex: none;
        display: flex;
        align-items: center;
    }

    .button {
        position: relative;
        width: 2.25rem;
        height: 2.25rem;
        min-height: 0;
        padding: 0;
        border-radius: 9px;
    }

    /* A finger needs more room than the button itself takes. */
    .button::after {
        content: '';
        position: absolute;
        inset: -7px -4px;
    }

    p {
        min-width: 2.125rem;
        font-size: 1rem;
        font-weight: 600;
        line-height: 1;
        text-align: center;
        font-variant-numeric: tabular-nums;
    }

    /* For screen readers only. */
    span {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
</style>
