<script>
    import {pop} from 'svelte-spa-router'
    import CardPrintable from './CardPrintable.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import {printSelection, toLabels} from '../database/printSelection'
    import Icon from './Icon.svelte'

    let tintColor = '#000'

    const handlePrint = () => {
        window.focus()
        window.print()
    }

    const handleMainMenu = () => {
        pop()
    }
</script>

<div class="kertas">
    {#if $printSelection.loading}
        <Loading />
    {:else if $printSelection.offline}
        <Offline />
    {:else if $printSelection.failed}
        <Notice kind="stop" title="Gagal memuat daftar print" alert>Muat ulang halaman ini.</Notice>
    {:else}
        {#each toLabels($printSelection.items) as label}
            <CardPrintable data={label} {tintColor} />
        {/each}
    {/if}
</div>
<div class='control'>
    <button on:click={handlePrint} disabled={!$printSelection.items.length} class="button primary"><Icon name="printer" />Print sekarang</button>
    <button on:click={handleMainMenu} class="button"><Icon name="arrow-left" />Kembali</button>
    <div class="color-picker">
        <label for="color">Warna tinta</label>
        <input id="color" type="color" bind:value={tintColor} class="picker">
    </div>
</div>

<style>
    .kertas {
        margin: 0 auto;
        width: 21cm;
        min-height: 29.7cm;
        padding: 20px;
        border: 1px dashed var(--border);
        background: #fff;
        display: grid;
        gap: 40px;
        grid-template-columns: repeat(2, auto);
        grid-auto-rows: max-content;
    }

    @media screen and (max-width: 680px) {
        .kertas {
            width: 100%;
            display: flex;
            flex-direction: column;
            margin-bottom: 190px;
        }
    }

    .control {
        position: fixed;
        top: 50px;
        right: 100px;
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    @media screen and (max-width: 680px) {
        .control {
            padding: 16px;
            background: #fff;
            width: 100%;
            top: auto;
            bottom: 0;
            left: 0;
        }
    }

    @media print {
        .kertas {
            border: none;
            margin: 0;
            padding: 0;
            width: 100%;
            height: 29.7cm;
        }

        .control {
            display: none;
        }
    }

    .color-picker {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .picker {
        width: 50px;
        height: 50px;
        cursor: pointer;
    }
</style>