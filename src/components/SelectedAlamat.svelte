<script>
    import {push} from 'svelte-spa-router'
    import {clearPrintSelection, countCustomers, downloadPdf, printSelection, toLabels} from '../database/printSelection'
    import CardSelectedAlamat from './CardSelectedAlamat.svelte'
    import Customer from './Customer.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import Icon from './Icon.svelte'
    import Loading from './Loading.svelte'
    import Notice from './Notice.svelte'
    import Offline from './Offline.svelte'
    import PageHeader from './PageHeader.svelte'
    import PrintItemDialog from './PrintItemDialog.svelte'
    import {clearToasts, showToast} from './Toasts.svelte'

    // The open dialog: 'clear', or 'edit' or 'delete' with the item it is about.
    let dialog = null

    $: customerCount = countCustomers($printSelection.items)
    $: labelCount = toLabels($printSelection.items).length
    $: counts = `${customerCount} pelanggan, ${labelCount} label`

    let isDownloading = false

    const handleDownload = async () => {
        isDownloading = true
        clearToasts()

        try {
            await downloadPdf()
            showToast('success', 'PDF label siap')
        } catch (error) {
            console.error(error)
            showToast('error', 'PDF gagal dibuat. Periksa internet, lalu coba lagi.')
        }

        isDownloading = false
    }
</script>

<div class="list">
    <div class="page-title">
        <PageHeader title="Daftar print"><p class="counts">{counts}</p></PageHeader>
    </div>
    <div class="side-title">
        <h2>Daftar print</h2>
        <p class="counts">{counts}</p>
    </div>
    <div class="scroll">
        {#if $printSelection.loading}
            <div class="loading">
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
    </div>
    <div class="print-to">
        <p>Print ke:</p>
        <div class="pair">
            <button class="button primary" disabled={!$printSelection.items.length} on:click={() => push('/print')}>
                <Icon name="printer" />Kertas A4
            </button>
            <button class="button primary" class:busy={isDownloading} disabled={isDownloading || !$printSelection.items.length} on:click={handleDownload}>
                {#if isDownloading}
                    <span class="spinner"></span>Membuat PDF...
                {:else}
                    <Icon name="label-printer" />Label 76 mm
                {/if}
            </button>
        </div>
    </div>
</div>

{#if dialog?.type === 'clear'}
    <DeleteDialog
        title="Kosongkan daftar print?"
        submitLabel="Kosongkan"
        successMessage="Daftar print dikosongkan"
        onDelete={() => clearPrintSelection($printSelection.items)}
        onClose={() => dialog = null}
    >
        <Customer
            nama="{customerCount} pelanggan"
            jumlah={labelCount}
            boxed
        />
        <Notice kind="warn" title="Daftar ini dipakai semua admin">Daftar print admin lain ikut kosong.</Notice>
        <Notice kind="calm" title="Data pelanggan tetap tersimpan." />
    </DeleteDialog>
{:else if dialog}
    <PrintItemDialog {...dialog} onClose={() => dialog = null} />
{/if}

<style>
    .list {
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--background);
    }

    .side-title {
        padding: 16px 16px 14px;
        display: none;
        background: #fff;
    }

    .counts {
        color: var(--muted);
        font-size: 0.875rem;
        line-height: 1.3;
    }

    .scroll {
        flex: 1;
        padding: 16px 16px 20px;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(21.25rem, 100%), 1fr));
        align-content: start;
        align-items: start;
        gap: 16px;
        overflow-y: auto;
    }

    /* Everything that is not a customer takes the full width. */
    .scroll > :global(:not(.card)) {
        grid-column: 1 / -1;
        justify-self: center;
    }

    .loading,
    .empty {
        padding: 40px 20px;
        color: var(--muted);
    }

    .print-to {
        padding: 10px 16px;
        border-top: 1px solid var(--line);
        display: grid;
        gap: 8px;
        background: #fff;
        font-size: 0.875rem;
        font-weight: 600;
    }

    .print-to .button {
        font-size: 0.9375rem;
    }

    @media (min-width: 41.25rem) and (max-width: 68.99rem) {
        .scroll,
        .print-to {
            padding-left: 24px;
            padding-right: 24px;
        }
    }

    @media (min-width: 69rem) {
        .page-title {
            display: none;
        }

        .side-title {
            display: block;
        }

        .scroll {
            padding-top: 0;
            background: #fff;
        }
    }
</style>
