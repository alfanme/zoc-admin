<script>
    import {clearPrintSelection, countCustomers, printSelection, toLabels} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Customer from './Customer.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import Icon from './Icon.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import PrintItemDialog from './PrintItemDialog.svelte'

    // The open dialog: 'clear', or 'edit' or 'delete' with the item it is about.
    let dialog = null
</script>

{#if $printSelection.loading}
    <div>
        <Loading />
    </div>
{:else if $printSelection.offline}
    <Offline />
{:else if $printSelection.failed}
    <Notice kind="stop" title="Gagal memuat daftar print" alert>Muat ulang halaman ini.</Notice>
{:else if $printSelection.items.length}
    {#each $printSelection.items as item (item.id)}
        <CardSelectedAlamat data={item} onOpen={(type) => dialog = {type, item}} />
    {/each}
    <button class="button plain soft-danger" on:click={() => dialog = {type: 'clear'}}>
        <Icon name="list-x" />Kosongkan daftar
    </button>
{:else}
    <p class="empty">Daftar print masih kosong.</p>
{/if}

{#if dialog?.type === 'clear'}
    <DeleteDialog
        title="Kosongkan daftar print?"
        submitLabel="Kosongkan"
        successMessage="Daftar print dikosongkan"
        onDelete={() => clearPrintSelection($printSelection.items)}
        onClose={() => dialog = null}
    >
        <Customer
            nama="{countCustomers($printSelection.items)} pelanggan"
            jumlah={toLabels($printSelection.items).length}
            boxed
        />
        <Notice kind="warn" title="Daftar ini dipakai semua admin">Daftar print admin lain ikut kosong.</Notice>
        <Notice kind="calm" title="Data pelanggan tetap tersimpan." />
    </DeleteDialog>
{:else if dialog}
    <PrintItemDialog {...dialog} onClose={() => dialog = null} />
{/if}

<style>
    div {
        display: flex;
        justify-content: center;
        padding: 40px 20px;
    }

    .button {
        width: 100%;
    }

    .empty {
        padding: 40px 20px;
        color: var(--muted);
        text-align: center;
    }
</style>
