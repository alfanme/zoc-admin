<script>
    import {printSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import PrintItemDialog from './PrintItemDialog.svelte'

    // The open dialog: 'edit' or 'delete', with the item it is about.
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
{:else}
    <p class="empty">Daftar print masih kosong.</p>
{/if}

{#if dialog}
    <PrintItemDialog {...dialog} onClose={() => dialog = null} />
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
