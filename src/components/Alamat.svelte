<script>
    import {push} from 'svelte-spa-router'
    import {addressBook, deleteAddress, searchByName} from '../database/addressBook'
    import {downloadPdf, isFor, printSelection, toLabels} from '../database/printSelection'
    import Navbar from './Navbar.svelte'
    import CardAlamat from './CardAlamat.svelte'
    import AlamatForm from './AlamatForm.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import SenderForm from './SenderForm.svelte'
    import SelectedAlamat from './SelectedAlamat.svelte'
    import Loading from './Loading.svelte'
    import {clearToasts, showToast} from './Toasts.svelte'
    import Offline from './Offline.svelte'

    let search = ''

    $: filtered = searchByName($addressBook.items, search)

    const handleResetSearch = () => {
        search = ''
    }

    // The open dialog: 'add', 'edit', 'select' or 'delete', with the address it is about.
    let dialog = null

    $: labelsToPrint = dialog?.type === 'delete'
        ? toLabels($printSelection.items.filter(item => isFor(item, dialog.address))).length
        : 0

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
            <button on:click={() => dialog = {type: 'add'}}>Pelanggan baru</button>
        </div>
        <div class='search-container'>
            <input bind:value={search} type="text" placeholder='Cari nama pelanggan' aria-label='Cari pelanggan'>
            {#if search.length}
            <button on:click={handleResetSearch} class='reset-button'><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
            {/if}
        </div>
        {#if $addressBook.loading}
            <div class='loading-container'>
                <Loading />
            </div>
        {:else if $addressBook.offline}
            <Offline />
        {:else if $addressBook.failed}
            <p class='no-data' role='alert'>Gagal memuat pelanggan. Muat ulang halaman ini.</p>
        {:else}
            <p class='found'>{search ? `${filtered.length} dari ` : ''}{$addressBook.items.length} pelanggan</p>
            <div class='alamat-wrapper'>
                {#if filtered.length}
                    {#each filtered as address (address.id)}
                        <CardAlamat
                            penerima={address}
                            handleDelete={() => dialog = {type: 'delete', address}}
                            handleEdit={() => dialog = {type: 'edit', address}}
                            handleSelect={() => dialog = {type: 'select', address}}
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
                <button on:click={handlePrint}>Kertas A4</button>
                <button on:click={handleDownload} disabled={isDownloading}>
                    {isDownloading ? 'Membuat PDF...' : 'Label 76 mm'}
                </button>
            </div>
        </div>
        <SelectedAlamat />
    </aside>
</section>

{#if dialog?.type === 'select'}
    <SenderForm address={dialog.address} onClose={closeDialog} />
{:else if dialog?.type === 'delete'}
    <DeleteDialog
        title="Hapus pelanggan ini?"
        successMessage="Pelanggan dihapus"
        onDelete={() => deleteAddress(dialog.address.id)}
        onClose={closeDialog}
    >
        <p><b>{dialog.address.nama}</b></p>
        <p>Hp. {dialog.address.hp}</p>
        <p>{dialog.address.alamat}</p>
        {#if labelsToPrint}
            <p class="note"><b>Masih ada di daftar print.</b> {labelsToPrint} label tetap tercetak, kecuali dihapus juga dari daftar print.</p>
        {/if}
        <p class="note">Tidak bisa dikembalikan. Data pelanggan ini terhapus selamanya.</p>
    </DeleteDialog>
{:else if dialog}
    <AlamatForm address={dialog.address} onClose={closeDialog} />
{/if}

<style>
    section {
        width: 100%;
        padding: 25px;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 20rem;
        column-gap: 2rem;
    }

    @media screen and (max-width: 680px) {
        section {
            display: flex;
            flex-direction: column-reverse;
        }
    }

    main {
        width: 100%;
    }

    @media screen and (max-width: 680px) {
        main {
            padding-top: 50px;
        }
    }

    aside {
        width: 100%;
    }

    @media screen and (max-width: 680px) {
        aside {
            padding-left: 0;
            padding-bottom: 25px;
            border-left: none;
            border-bottom: 1px solid #eee;
        }
    }

    .alamat-header {
        width: 100%;
        margin-bottom: 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    button {
        padding: 10px;
        background: none;
        margin: 0;
        border: none;
        border-radius: 5px;
        outline: none;
        color: #4088FF;
        cursor: pointer;
        transition: all 0.3s ease;
    }

    button:hover {
        background: #eaf4ff;
    }

    .button-group {
        display: flex;
        align-items: center;
        gap: 0.25rem;
    }

    .loading-container {
        display: flex;
        justify-content: center;
        align-items: center;
        margin: 25px 0;
    }

    .alamat-wrapper {
        margin-top: 10px;
        width: 100%;
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 20px;
    }

    @media screen and (max-width: 680px) {
        .alamat-wrapper {
            display: flex;
            flex-direction: column;
        }
    }

    .search-container {
        display: flex;
        gap: 1rem;
    }

    .reset-button {
        width: 4rem;
    }

    input {
        width: 100%;
        border: 1px solid #ccc;
        outline: none;
        border-radius: 10px;
        padding: 15px;
        margin: 0;
    }

    @media screen and (max-width: 680px) {
        input {
            padding: 15px;
            font-size: 16px;
        }
    }

    input:hover {
        border: 1px solid #eee;
    }

    input:focus {
        box-shadow: 0 0 0 3px #4088FF;
    }

    .no-data {
        margin-top: 25px;
        margin-left: 30px;
    }

    .found {
        margin: 25px 0;
        color: #333;
    }
</style>