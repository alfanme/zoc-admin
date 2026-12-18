<script>
    import {addToPrintSelection} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import FormDialog from './FormDialog.svelte'
    import Icon from './Icon.svelte'

    export let address
    export let onClose

    const PEMPEK_ZASKIA = {
        nama: 'Pempek Zaskia',
        hp: 'WA: +62 857-5872-1955',
        keterangan: 'IG: @pempekzaskia'
    }

    const options = [
        'Pempek Zaskia',
        'Pengirim lain'
    ]
    let selected = 'Pempek Zaskia'

    let nama = '', hp = '', keterangan = ''
    let jumlah = 1

    const handleSave = () => addToPrintSelection({
        penerima: address,
        pengirim: selected === 'Pengirim lain'
            ? {nama, hp: hp ? `HP. ${hp}` : '', keterangan}
            : PEMPEK_ZASKIA,
        jumlah
    })
</script>

<FormDialog submitLabel="Tambah" successMessage="{address.nama} masuk daftar print" onSave={handleSave} {onClose}>
    <h2>Tambah ke daftar print</h2>
    <Customer nama={address.nama} hp={address.hp} alamat={address.alamat} boxed />

    <h2>Pengirim</h2>
    <div class="radio-wrapper">
        {#each options as value}
            <label>
                <input class='radio' type="radio" {value} bind:group={selected}>
                {value}
            </label>
        {/each}
    </div>

    {#if selected === 'Pengirim lain'}
    <input class='field' bind:value={nama} type="text" placeholder="Nama pengirim" required>
    <input class='field' bind:value={hp} type="text" placeholder="No. HP pengirim (boleh kosong)">
    <input class='field' bind:value={keterangan} type="text" placeholder="Keterangan (boleh kosong)">
    {/if}

    <h2>Jumlah label</h2>
    <div class="amount-wrapper">
        <button type="button" on:click={() => jumlah = Math.max(1, jumlah - 1)} class="button" aria-label="Kurangi">
            <Icon name="minus" />
        </button>
        <input class="field" aria-label="Jumlah label" type="number" min="1" step="1" required bind:value={jumlah}>
        <button type="button" on:click={() => jumlah++} class="button" aria-label="Tambah jumlah">
            <Icon name="plus" />
        </button>
    </div>
</FormDialog>

<style>
    .radio-wrapper {
        display: grid;
        gap: 8px;
    }

    label {
        min-height: 48px;
        padding: 0 14px;
        border: 2px solid var(--border);
        border-radius: 10px;
        display: flex;
        align-items: center;
        gap: 12px;
        font-size: 0.9375rem;
        cursor: pointer;
    }

    label:hover {
        background: var(--background);
    }

    label:has(:checked) {
        border-color: var(--blue);
        font-weight: 600;
    }

    label:has(:focus-visible) {
        background: var(--tint);
    }

    .radio {
        width: 1.375rem;
        height: 1.375rem;
        flex: none;
        outline: none;
        accent-color: var(--blue);
    }

    .amount-wrapper {
        display: grid;
        grid-template-columns: 64px minmax(0, 1fr) 64px;
        gap: 8px;
    }

    .amount-wrapper .field {
        text-align: center;
        font-weight: 600;
        appearance: textfield;
    }

    .amount-wrapper .field::-webkit-inner-spin-button {
        -webkit-appearance: none;
    }
</style>
