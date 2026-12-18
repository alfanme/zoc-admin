<script>
    import {printSelection, removeFromPrintSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import Loading from './Loading.svelte'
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
    <p>Gagal memuat alamat terpilih. Muat ulang halaman ini.</p>
{:else if $printSelection.items.length}
    {#each $printSelection.items as item (item.id)}
        <CardSelectedAlamat data={item} handleDelete={() => itemToDelete = item} />
    {/each}
{:else}
    <p>Belum ada alamat terpilih untuk di-print ...</p>
{/if}

{#if itemToDelete}
    <DeleteDialog
        title="Hapus dari daftar print?"
        successMessage="Alamat dihapus dari daftar print"
        onDelete={() => removeFromPrintSelection(itemToDelete.id)}
        onClose={() => itemToDelete = null}
    >
        <p><b>{itemToDelete.penerima.nama}</b></p>
        <p>Pengirim: {itemToDelete.pengirim.nama}</p>
        <p>Jumlah: {itemToDelete.jumlah}</p>
        <p class="note">Data pelanggan tetap tersimpan.</p>
    </DeleteDialog>
{/if}

<style>
    div {
        display: flex;
        justify-content: center;
        margin: 25px 0;
    }
</style>
