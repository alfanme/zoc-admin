<script>
    import {addToPrintSelection, updatePrintItem} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import FormDialog from './FormDialog.svelte'
    import Icon from './Icon.svelte'

    // Who the labels are for. Leave it out to change an item that is already in the list.
    export let address = undefined
    export let item = undefined
    export let title = 'Tambah ke daftar print'
    // Starts with a sender other than Pempek Zaskia.
    export let isCustom = false
    export let onClose

    const PEMPEK_ZASKIA = {
        nama: 'Pempek Zaskia',
        hp: 'WA: +62 857-5872-1955',
        keterangan: 'IG: @pempekzaskia'
    }

    // Only phone numbers typed here are saved with "HP." in front.
    const PHONE_MARK = /^HP\. /

    let nama = '', hp = '', keterangan = ''
    let jumlah = 1

    if (item) {
        jumlah = item.jumlah
        isCustom = item.pengirim.nama !== PEMPEK_ZASKIA.nama || item.pengirim.hp !== PEMPEK_ZASKIA.hp
        if (isCustom) {
            ({nama, hp, keterangan} = item.pengirim)
            hp = hp.replace(PHONE_MARK, '')
        }
    }

    const {nama: customer, hp: phone, alamat} = address ?? item.penerima
    let field

    // Counts as typing, so the form does not close by accident afterwards.
    const step = (change) => {
        change()
        field.dispatchEvent(new Event('input', {bubbles: true}))
    }

    const handleSave = () => {
        const pengirim = isCustom
            ? {nama, hp: hp ? `HP. ${hp}` : '', keterangan}
            : PEMPEK_ZASKIA

        return item
            ? updatePrintItem(item.id, {pengirim, jumlah})
            : addToPrintSelection({penerima: address, pengirim, jumlah})
    }
</script>

<FormDialog
    submitLabel={item ? 'Simpan' : 'Tambah'}
    successMessage={item ? 'Label diperbarui' : `${customer} masuk daftar print`}
    onSave={handleSave}
    {onClose}
>
    <h2>{title}</h2>
    <Customer nama={customer} hp={phone} {alamat} boxed />

    <fieldset>
        <legend>Pengirim</legend>
        {#each [PEMPEK_ZASKIA.nama, 'Pengirim lain'] as label, i}
            <label class="option">
                <input type="radio" value={i === 1} bind:group={isCustom}>
                {label}
            </label>
        {/each}
    </fieldset>

    {#if isCustom}
        <label>Nama pengirim<input class="field" bind:value={nama} type="text" placeholder="Contoh: Toko Melati" required></label>
        <label>No. HP pengirim (boleh kosong)<input class="field" bind:value={hp} type="text" inputmode="tel" placeholder="Contoh: 0812-3456-7890"></label>
        <label>Keterangan (boleh kosong)<input class="field" bind:value={keterangan} type="text" placeholder="Contoh: IG: @tokomelati"></label>
    {/if}

    <label for="jumlah">Jumlah label</label>
    <div class="amount-wrapper">
        <button type="button" on:click={() => step(() => field.stepDown())} class="button" aria-label="Kurangi" aria-disabled={!(jumlah > 1)}>
            <Icon name="minus" />
        </button>
        <input class="field" id="jumlah" type="number" min="1" step="1" required bind:value={jumlah} bind:this={field}>
        <button type="button" on:click={() => step(() => field.stepUp())} class="button" aria-label="Tambah jumlah">
            <Icon name="plus" />
        </button>
    </div>
</FormDialog>

<style>
    fieldset {
        border: none;
        display: grid;
        gap: 8px;
    }

    legend {
        padding-bottom: 6px;
        font-size: 0.875rem;
    }

    .option {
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

    .option:hover {
        background: var(--background);
    }

    .option:has(:checked) {
        border-color: var(--blue);
        font-weight: 600;
    }

    .option:has(:focus-visible) {
        background: var(--tint);
    }

    .option input {
        width: 1.375rem;
        height: 1.375rem;
        flex: none;
        outline: none;
        accent-color: var(--blue);
    }

    label[for] {
        margin-bottom: -10px;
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
