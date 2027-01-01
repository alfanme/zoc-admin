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

    const DEFAULT_SENDER = {
        name: 'Pempek Zaskia',
        phone: 'WA: +62 857-5872-1955',
        details: 'IG: @pempekzaskia'
    }

    // Only phone numbers typed here are saved with "HP." in front.
    const PHONE_MARK = /^HP\. /

    let name = '', phone = '', details = ''
    let amount = 1

    if (item) {
        amount = item.amount
        isCustom = item.sender.name !== DEFAULT_SENDER.name || item.sender.phone !== DEFAULT_SENDER.phone
        if (isCustom) {
            ({name, phone, details} = item.sender)
            phone = phone.replace(PHONE_MARK, '')
        }
    }

    const {name: customerName, phone: customerPhone, address: customerAddress} = address ?? item.recipient
    let field

    // Counts as typing, so the form does not close by accident afterwards.
    const step = (change) => {
        change()
        field.dispatchEvent(new Event('input', {bubbles: true}))
    }

    const handleSave = () => {
        const sender = isCustom
            ? {name, phone: phone ? `HP. ${phone}` : '', details}
            : DEFAULT_SENDER

        return item
            ? updatePrintItem(item.id, {sender, amount})
            : addToPrintSelection({recipient: address, sender, amount})
    }
</script>

<FormDialog
    submitLabel={item ? 'Simpan' : 'Tambah'}
    successMessage={item ? 'Label diperbarui' : `${customerName} masuk daftar print`}
    onSave={handleSave}
    {onClose}
>
    <h2>{title}</h2>
    <Customer name={customerName} phone={customerPhone} address={customerAddress} boxed />

    <fieldset>
        <legend>Pengirim</legend>
        {#each [DEFAULT_SENDER.name, 'Pengirim lain'] as label, i}
            <label class="option">
                <input type="radio" value={i === 1} bind:group={isCustom}>
                {label}
            </label>
        {/each}
    </fieldset>

    {#if isCustom}
        <label>Nama pengirim<input class="field" bind:value={name} type="text" placeholder="Contoh: Toko Melati" required></label>
        <label>No. HP pengirim (boleh kosong)<input class="field" bind:value={phone} type="text" inputmode="tel" placeholder="Contoh: 0812-3456-7890"></label>
        <label>Keterangan (boleh kosong)<input class="field" bind:value={details} type="text" placeholder="Contoh: IG: @tokomelati"></label>
    {/if}

    <label for="amount">Jumlah label</label>
    <div class="amount-wrapper">
        <button type="button" on:click={() => step(() => field.stepDown())} class="button" aria-label="Kurangi" aria-disabled={!(amount > 1)}>
            <Icon name="minus" />
        </button>
        <input class="field" id="amount" type="number" min="1" step="1" required bind:value={amount} bind:this={field}>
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
