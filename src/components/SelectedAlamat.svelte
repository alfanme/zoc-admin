<script>
    import {printSelection, removeFromPrintSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Loading from './Loading.svelte'

    let deleteFailed = false

    const handleDelete = async (id) => {
        deleteFailed = false
        try {
            await removeFromPrintSelection(id)
        } catch (error) {
            console.error(error)
            deleteFailed = true
        }
    }
</script>

{#if deleteFailed}
    <p role="alert">Gagal menghapus alamat terpilih. Coba lagi.</p>
{/if}

{#if $printSelection.loading}
    <div>
        <Loading />
    </div>
{:else if $printSelection.failed}
    <p>Gagal memuat alamat terpilih. Muat ulang halaman ini.</p>
{:else if $printSelection.items.length}
    {#each $printSelection.items as item (item.id)}
        <CardSelectedAlamat data={item} handleDelete={() => handleDelete(item.id)} />
    {/each}
{:else}
    <p>Belum ada alamat terpilih untuk di-print ...</p>
{/if}

<style>
    div {
        display: flex;
        justify-content: center;
        margin: 25px 0;
    }
</style>
