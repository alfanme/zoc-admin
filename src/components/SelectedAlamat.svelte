<script>
    import {printSelection, removeFromPrintSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Customer from './Customer.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'

    // The item waiting for the user to confirm its removal.
    let itemToDelete = null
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
        <CardSelectedAlamat data={item} handleDelete={() => itemToDelete = item} />
    {/each}
{:else}
    <p class="empty">Daftar print masih kosong.</p>
{/if}

{#if itemToDelete}
    <DeleteDialog
        title="Hapus dari daftar print?"
        successMessage="Dihapus dari daftar print"
        onDelete={() => removeFromPrintSelection(itemToDelete.id)}
        onClose={() => itemToDelete = null}
    >
        <Customer
            {...itemToDelete.penerima}
            pengirim={itemToDelete.pengirim.nama}
            jumlah={itemToDelete.jumlah}
            boxed
        />
        <Notice kind="calm" title="Data pelanggan tetap tersimpan." />
    </DeleteDialog>
{/if}

<style>
    div {
        display: flex;
        justify-content: center;
        padding: 40px 20px;
    }

    .empty {
        padding: 40px 20px;
        color: var(--muted);
        text-align: center;
    }
</style>
