<script>
    import Customer from './Customer.svelte'
    import Icon from './Icon.svelte'

    export let recipient
    // The number of labels of this customer in the print list, or null while still loading.
    export let labelCount
    export let handleEdit
    export let handleSelect
</script>

<div class='card'>
    <Customer name={recipient.name} phone={recipient.phone} address={recipient.address} short />

    <div class='buttons-wrapper pair'>
        <button on:click={handleEdit} class='button edit' aria-label='Ubah {recipient.name}'>
            <Icon name="square-pen" />Ubah
        </button>
        {#if labelCount === null}
            <button type="button" disabled class='button print' aria-busy='true' aria-label='Memuat status print {recipient.name}'>
                Memuat...
            </button>
        {:else if labelCount}
            <button on:click={handleSelect} class='button tinted print' aria-label='{recipient.name}, di daftar print, {labelCount} label, lihat'>
                <Icon name="list-checks" />Di daftar <span class="badge">{labelCount}</span>
            </button>
        {:else}
            <button on:click={handleSelect} class='button primary print' aria-label='Tambah print, {recipient.name}'>
                <Icon name="list-plus" />Tambah print
            </button>
        {/if}
    </div>
</div>

<style>
    .card {
        padding: 18px 16px 16px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }

    .buttons-wrapper {
        margin-top: auto;
    }

    .print {
        padding: 0 6px;
    }
</style>
