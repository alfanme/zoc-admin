<script>
    import {addToPrintSelection} from '../database/printSelection'
    import FormDialog from './FormDialog.svelte'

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
    <h1>Tambah ke daftar print</h1>
    <div>
        <p><b>{address.nama}</b></p>
        <p>Hp. {address.hp}</p>
        <p>{address.alamat}</p>
    </div>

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
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-minus"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
        <input class="field" aria-label="Jumlah label" type="number" min="1" step="1" required bind:value={jumlah}>
        <button type="button" on:click={() => jumlah++} class="button" aria-label="Tambah jumlah">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-plus"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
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
