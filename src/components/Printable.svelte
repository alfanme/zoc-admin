<script>
    import CardPrintable from './CardPrintable.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import PageHeader from './PageHeader.svelte'
    import {printSelection, toLabels} from '../database/printSelection'
    import Icon from './Icon.svelte'

    let tintColor = '#000000'

    const handlePrint = () => {
        window.focus()
        window.print()
    }
</script>

<div class="page">
    <div class="screen-only">
        <PageHeader title="Kertas A4" />
    </div>
    <div class="scroll">
        {#if $printSelection.loading}
            <div class="loading"><Loading /></div>
        {:else if $printSelection.offline}
            <Offline />
        {:else if $printSelection.failed}
            <Notice kind="stop" title="Gagal memuat daftar print" alert>Muat ulang halaman ini.</Notice>
        {:else if $printSelection.items.length}
            <div class="kertas">
                {#each toLabels($printSelection.items) as label}
                    <CardPrintable data={label} {tintColor} />
                {/each}
            </div>
        {:else}
            <p class="empty">Daftar print masih kosong.</p>
        {/if}
    </div>
    <div class="control pair screen-only">
        <label class="button">Warna tinta<input type="color" bind:value={tintColor}></label>
        <button on:click={handlePrint} disabled={!$printSelection.items.length} class="button primary"><Icon name="printer" />Print sekarang</button>
    </div>
</div>

<style>
    .scroll {
        padding: 16px;
    }

    .kertas {
        display: grid;
        grid-auto-rows: max-content;
    }

    .loading {
        padding: 40px 20px;
        display: flex;
        justify-content: center;
    }

    .empty {
        padding: 40px 20px;
        color: var(--muted);
        text-align: center;
    }

    @media screen {
        .page {
            height: 100%;
            display: flex;
            flex-direction: column;
        }

        .scroll {
            flex: 1;
            overflow-y: auto;
        }

        .kertas {
            max-width: 720px;
            margin: 0 auto;
            padding: 16px;
            gap: 16px;
            justify-items: center;
            background: #fff;
            box-shadow: 0 1px 8px rgba(0, 0, 0, 0.14);
        }

        .control {
            padding: 10px 16px;
            border-top: 1px solid var(--line);
            background: #fff;
        }

        .control .button {
            width: 100%;
            max-width: 220px;
        }

        .control .button:first-child {
            justify-self: end;
        }

        .button:focus-within:has(:focus-visible) {
            color: #fff;
            background: var(--ink);
        }

        input {
            width: 30px;
            height: 30px;
            border: 2px solid #fff;
            border-radius: 50%;
            appearance: none;
            outline: none;
            overflow: hidden;
            background: none;
            box-shadow: 0 0 0 1px var(--border);
            cursor: pointer;
        }

        input::-webkit-color-swatch-wrapper {
            padding: 0;
        }

        input::-webkit-color-swatch {
            border: none;
            border-radius: 50%;
        }
    }

    @media screen and (min-width: 41.25rem) {
        .kertas {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }

    @media print {
        .kertas {
            width: 100%;
            height: 29.7cm;
            gap: 40px;
            grid-template-columns: repeat(2, auto);
        }

        .scroll {
            padding: 0;
        }

        .screen-only {
            display: none;
        }
    }
</style>
