<script>
    import {printSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import PrintItemDialog from './PrintItemDialog.svelte'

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
    <PrintItemDialog item={itemToDelete} onClose={() => itemToDelete = null} />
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
