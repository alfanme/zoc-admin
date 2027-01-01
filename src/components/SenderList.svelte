<script>
    import {isFor, printSelection, toLabels} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import FormDialog from './FormDialog.svelte'
    import Icon from './Icon.svelte'
    import PrintItemButtons from './PrintItemButtons.svelte'
    import PrintItemCounter from './PrintItemCounter.svelte'
    import PrintItemDialog from './PrintItemDialog.svelte'
    import SenderForm from './SenderForm.svelte'

    // A customer in the print list, with one item for each sender.
    export let address
    export let onClose

    $: items = $printSelection.items.filter(item => isFor(item, address))

    // What is open instead of this list: 'add', or 'edit' or 'delete' with an item.
    let dialog = null
    const closeDialog = () => dialog = null

    $: if (!items.length && !dialog) onClose()
</script>

{#if dialog?.type === 'add'}
    <SenderForm {address} title="Tambah pengirim" isCustom onClose={closeDialog} />
{:else if dialog}
    <PrintItemDialog type={dialog.type} item={dialog.item} onClose={closeDialog} />
{:else}
    <FormDialog {onClose}>
        <h2>Di daftar print</h2>
        <Customer name={address.name} phone={address.phone} address={address.address} amount={toLabels(items).length} boxed />
        <div class="senders">
            <p>Pengirim</p>
            {#each items as item (item.id)}
                <div class="sender">
                    <div class="head">
                        <p class="name"><Icon name="store" />{item.sender.name}</p>
                        <PrintItemCounter {item} />
                    </div>
                    <PrintItemButtons {item} onOpen={(type) => dialog = {type, item}} />
                </div>
            {/each}
        </div>
        <button type="button" class="button" on:click={() => dialog = {type: 'add'}}>
            <Icon name="plus" />Tambah pengirim lain
        </button>
    </FormDialog>
{/if}

<style>
    .senders {
        display: grid;
        gap: 10px;
    }

    p {
        font-size: 0.875rem;
    }

    .head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }

    .name {
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.9375rem;
        font-weight: 600;
        overflow-wrap: anywhere;
    }

    .name :global(svg) {
        color: var(--icon);
    }

    .sender {
        padding: 14px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: grid;
        gap: 14px;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }
</style>
