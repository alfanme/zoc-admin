<script>
    import {printSelection} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Loading from './Loading.svelte'
</script>

{#if $printSelection.loading}
    <div>
        <Loading />
    </div>
{:else if $printSelection.failed}
    <p>Gagal memuat alamat terpilih. Muat ulang halaman ini.</p>
{:else if $printSelection.items.length}
    {#each $printSelection.items as item (item.id)}
        <CardSelectedAlamat data={item} />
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
