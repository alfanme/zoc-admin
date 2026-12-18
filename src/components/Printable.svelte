<script>
    import {pop} from 'svelte-spa-router'
    import CardPrintable from './CardPrintable.svelte'
    import Loading from './Loading.svelte'
    import Offline from './Offline.svelte'
    import {printSelection, toLabels} from '../database/printSelection'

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
        <p>Gagal memuat daftar print. Muat ulang halaman ini.</p>
    {:else}
        {#each toLabels($printSelection.items) as label}
            <CardPrintable data={label} {tintColor} />
        {/each}
    {/if}
</div>
<div class='control'>
    <button on:click={handlePrint} disabled={!$printSelection.items.length} class="print">Print sekarang</button>
    <button on:click={handleMainMenu} class="home">Kembali</button>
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
        border: 1px dashed #ccc;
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
            margin-bottom: 150px;
        }
    }

    button {
        width: 100%;
        padding: 10px;
        border: none;
        color: #333;
        background: #eee;
        border-radius: 7.5px;
        cursor: pointer;
    }

    .print {
        color: #fff;
        background: #4088FF;
    }

    .home:hover {
        color: #fff;
        background: orange;
    }

    .control {
        position: fixed;
        top: 50px;
        right: 100px;
        display: flex;
        flex-direction: column;
    }

    @media screen and (max-width: 680px) {
        .control {
            padding: 25px;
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
        margin-top: 16px;
    }
    .picker {
        width: 50px;
        height: 50px;
        cursor: pointer;
    }
</style>