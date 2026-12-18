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
    <p><b>{address.nama}</b></p>
    <p>Hp. {address.hp}</p>
    <p>{address.alamat}</p>

    <h1 class="h1-second">Pengirim</h1>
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
    <input class='field field-bottom' bind:value={keterangan} type="text" placeholder="Keterangan (boleh kosong)">
    {/if}

    <h1>Jumlah label</h1>
    <div class="amount-wrapper">
        <button type="button" on:click={() => jumlah = Math.max(1, jumlah - 1)}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-minus"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
        <input type="number" min="1" step="1" required bind:value={jumlah}>
        <button type="button" on:click={() => jumlah++}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-plus"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        </button>
    </div>
</FormDialog>

<style>
    .h1-second {
        margin-top: 25px;
    }

    p {
        line-height: 1.5;
    }

    .field-bottom {
        margin-bottom: 25px;
    }

    .radio-wrapper {
        width: 100%;
        height: 50px;
        margin-bottom: 25px;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    label {
        display: flex;
        align-items: center;
        font-size: 15px;
        padding-left: 10px;
        width: calc(50% - 7.5px);
        height: 100%;
        border: 1px solid #eee;
        border-radius: 7.5px;
        cursor: pointer;
    }

    label:hover {
        background: #eee;
    }

    .radio {
        width: 32px;
        margin: 0;
        margin-right: 10px;
        height: 32px;
        cursor: pointer;
    }

    .amount-wrapper {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .amount-wrapper > input {
        height: 3em;
        width: 3em;
        text-align: center;
        border: none;
        outline: none;
    }

    /* Chrome, Safari, Edge, Opera */
    .amount-wrapper > input::-webkit-outer-spin-button,
    .amount-wrapper > input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }

    /* Firefox */
    .amount-wrapper > input[type=number] {
        -moz-appearance: textfield;
    }

    .amount-wrapper > button {
        display: grid;
        place-items: center;
        height: 3em;
        width: 3em;
        border-radius: 1.5em;
        border: none;
        margin: 0;
        cursor: pointer;
        background: #eee;
        color: #333;
    }

    .amount-wrapper > button:active {
        background: #f5f5f5;
        color: #888;
    }
</style>
