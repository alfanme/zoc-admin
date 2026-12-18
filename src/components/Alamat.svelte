<script>
    import {push} from 'svelte-spa-router'
    import {addressBook, deleteAddress, searchAddresses} from '../database/addressBook'
    import {downloadPdf, isFor, printSelection, toLabels} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import Notice from './Notice.svelte'
    import Navbar from './Navbar.svelte'
    import CardAlamat from './CardAlamat.svelte'
    import AlamatForm from './AlamatForm.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import SenderForm from './SenderForm.svelte'
    import SenderList from './SenderList.svelte'
    import SelectedAlamat from './SelectedAlamat.svelte'
    import Loading from './Loading.svelte'
    import {clearToasts, showToast} from './Toasts.svelte'
    import Offline from './Offline.svelte'
    import Icon from './Icon.svelte'

    let search = ''

    $: filtered = searchAddresses($addressBook.items, search)

    // The open dialog: 'add', 'edit', 'select', 'senders' or 'delete', with the address it is about.
    let dialog = null

    $: countLabels = (address) =>
        toLabels($printSelection.items.filter(item => isFor(item, address))).length

    const closeDialog = () => {
        dialog = null
    }

    const handlePrint = () => {
        push('/print')
    }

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

<Navbar />
<section>
    <main>
        <div class='alamat-header'>
            <h1>Pelanggan</h1>
            <button class="button" on:click={() => dialog = {type: 'add'}}><Icon name="user-plus" />Pelanggan baru</button>
        </div>
        <input class="field" bind:value={search} type="search" placeholder="Cari nama, HP, atau alamat" aria-label="Cari pelanggan">
        {#if $addressBook.loading}
            <div class='loading-container'>
                <Loading />
            </div>
        {:else if $addressBook.offline}
            <Offline />
        {:else if $addressBook.failed}
            <Notice kind="stop" title="Gagal memuat pelanggan" alert>Muat ulang halaman ini.</Notice>
        {:else}
            <p class='found'>{search ? `${filtered.length} dari ` : ''}{$addressBook.items.length} pelanggan</p>
            <div class='alamat-wrapper'>
                {#if filtered.length}
                    {#each filtered as address (address.id)}
                        <CardAlamat
                            penerima={address}
                            jumlah={countLabels(address)}
                            handleDelete={() => dialog = {type: 'delete', address}}
                            handleEdit={() => dialog = {type: 'edit', address}}
                            handleSelect={() => dialog = {type: countLabels(address) ? 'senders' : 'select', address}}
                        />
                    {/each}
                {:else}
                    <p class='no-data'>{search ? `"${search.trim()}" tidak ditemukan.` : 'Belum ada pelanggan.'}</p>
                {/if}
            </div>
        {/if}
    </main>
    <aside>
        <div class='alamat-header'>
            <h1>Daftar print</h1>
            <div class='button-group'>
                <button class="button primary" on:click={handlePrint}><Icon name="printer" />Kertas A4</button>
                <button class="button primary" class:busy={isDownloading} on:click={handleDownload} disabled={isDownloading}>
                    {#if isDownloading}
                        <span class="spinner"></span>Membuat PDF...
                    {:else}
                        <Icon name="label-printer" />Label 76 mm
                    {/if}
                </button>
            </div>
        </div>
        <SelectedAlamat />
    </aside>
</section>

{#if dialog?.type === 'select'}
    <SenderForm address={dialog.address} onClose={closeDialog} />
{:else if dialog?.type === 'senders'}
    <SenderList address={dialog.address} onClose={closeDialog} />
{:else if dialog?.type === 'delete'}
    <DeleteDialog
        title="Hapus pelanggan ini?"
        successMessage="Pelanggan dihapus"
        onDelete={() => deleteAddress(dialog.address.id)}
        onClose={closeDialog}
    >
        <Customer nama={dialog.address.nama} hp={dialog.address.hp} alamat={dialog.address.alamat} boxed />
        {#if countLabels(dialog.address)}
            <Notice kind="warn" title="Masih ada di daftar print">
                {countLabels(dialog.address)} label tetap tercetak, kecuali dihapus juga dari daftar print.
            </Notice>
        {/if}
        <Notice kind="stop" title="Tidak bisa dikembalikan">Data pelanggan ini terhapus selamanya.</Notice>
    </DeleteDialog>
{:else if dialog}
    <AlamatForm
        address={dialog.address}
        isInPrintList={dialog.address && countLabels(dialog.address) > 0}
        onClose={closeDialog}
    />
{/if}

<style>
    section {
        padding: 24px;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22.5rem;
        gap: 24px;
        align-items: start;
    }

    .alamat-header {
        margin-bottom: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
    }

    aside .button-group {
        width: 100%;
    }

    aside .button {
        flex: 1;
    }

    .button-group {
        display: flex;
        gap: 8px;
    }

    .loading-container {
        padding: 40px 20px;
        display: flex;
        justify-content: center;
    }

    .alamat-wrapper {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(21.25rem, 100%), 1fr));
        gap: 16px;
    }

    .found {
        margin: 12px 0;
        color: var(--muted);
        font-size: 0.875rem;
    }

    .no-data {
        padding: 40px 20px;
        color: var(--muted);
        text-align: center;
    }

    @media screen and (max-width: 680px) {
        section {
            padding: 16px;
            display: flex;
            flex-direction: column-reverse;
            align-items: stretch;
        }
    }
</style>
