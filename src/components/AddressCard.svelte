<script>
    import Customer from './Customer.svelte'
    import Icon from './Icon.svelte'

    export let penerima
    // The number of labels of this customer in the print list, or null while still loading.
    export let jumlah
    export let handleEdit
    export let handleSelect
</script>

<div class='card'>
    <Customer nama={penerima.nama} hp={penerima.hp} alamat={penerima.alamat} short />

    <div class='buttons-wrapper pair'>
        <button on:click={handleEdit} class='button edit' aria-label='Ubah {penerima.nama}'>
            <Icon name="square-pen" />Ubah
        </button>
        {#if jumlah === null}
            <button type="button" disabled class='button print' aria-busy='true' aria-label='Memuat status print {penerima.nama}'>
                Memuat...
            </button>
        {:else if jumlah}
            <button on:click={handleSelect} class='button tinted print' aria-label='{penerima.nama}, di daftar print, {jumlah} label, lihat'>
                <Icon name="list-checks" />Di daftar <span class="badge">{jumlah}</span>
            </button>
        {:else}
            <button on:click={handleSelect} class='button primary print' aria-label='Tambah print, {penerima.nama}'>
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
