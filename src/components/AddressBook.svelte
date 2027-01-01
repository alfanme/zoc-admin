<script>
    import {onDestroy} from 'svelte'
    import {push} from 'svelte-spa-router'
    import {addressBook, deleteAddress, searchAddresses} from '../database/addressBook'
    import {isFor, printSelection, toLabels} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import Notice from './Notice.svelte'
    import Navbar from './Navbar.svelte'
    import AddressCard from './AddressCard.svelte'
    import AddressForm from './AddressForm.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import SenderForm from './SenderForm.svelte'
    import SenderList from './SenderList.svelte'
    import PrintSelection from './PrintSelection.svelte'
    import Loading from './Loading.svelte'
    import Offline from './Offline.svelte'
    import Icon from './Icon.svelte'

    // From the router: 'print-list' opens the print list on screens too small to show it beside the customers.
    export let params = undefined

    const PAGE_SIZE = 40

    let search = ''
    let activeSearch = ''
    let searchInput
    let searchTimer

    const scheduleSearch = (value) => {
        clearTimeout(searchTimer)
        const trimmed = value.trim()
        if (!trimmed) {
            activeSearch = ''
            return
        }
        searchTimer = setTimeout(() => {
            activeSearch = trimmed
        }, 120)
    }

    $: scheduleSearch(search)
    onDestroy(() => clearTimeout(searchTimer))

    const clearSearch = () => {
        clearTimeout(searchTimer)
        search = ''
        activeSearch = ''
        searchInput.focus()
    }

    let visibleCount = PAGE_SIZE
    let scrollContainer
    let lastActiveSearch = ''

    $: if (activeSearch !== lastActiveSearch) {
        lastActiveSearch = activeSearch
        visibleCount = PAGE_SIZE
        if (scrollContainer) scrollContainer.scrollTop = 0
    }

    $: filtered = searchAddresses($addressBook.items, activeSearch)
    $: visible = filtered.slice(0, visibleCount)
    $: hasMore = visibleCount < filtered.length

    const loadMore = (node) => {
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) {
                visibleCount = Math.min(visibleCount + PAGE_SIZE, filtered.length)
            }
        }, { root: scrollContainer ?? node.closest('.scroll'), rootMargin: '400px' })
        observer.observe(node)

        return {
            update: () => {
                observer.unobserve(node)
                observer.observe(node)
            },
            destroy: () => observer.disconnect(),
        }
    }

    // The open dialog: 'add', 'edit', 'select', 'senders' or 'delete', with the address it is about.
    let dialog = null

    const indexPrintSelection = (items) => {
        const byId = new Map()
        const legacy = []
        let total = 0
        for (const item of items) {
            const count = toLabels([item]).length
            total += count
            if (item.addressId) {
                byId.set(item.addressId, (byId.get(item.addressId) ?? 0) + count)
            } else {
                legacy.push({ item, count })
            }
        }
        return { byId, legacy, total }
    }

    $: printCounts = indexPrintSelection($printSelection.items)

    $: labelCount = printCounts.total

    $: countLabels = (address) => {
        let count = printCounts.byId.get(address.id) ?? 0
        for (const entry of printCounts.legacy) {
            if (isFor(entry.item, address)) count += entry.count
        }
        return count
    }

    const closeDialog = () => {
        dialog = null
    }
</script>

<div class="page">
    <Navbar />
    <section>
        <main>
            <div class="find">
                <div class="search">
                    <input class="field" bind:this={searchInput} bind:value={search} type="search" placeholder="Cari nama, HP, atau alamat" aria-label="Cari pelanggan">
                    {#if search}
                        <button class="button plain clear" aria-label="Hapus pencarian" on:click={clearSearch}><Icon name="x" /></button>
                    {/if}
                </div>
                <button class="button new" on:click={() => dialog = {type: 'add'}}><Icon name="user-plus" />Pelanggan baru</button>
            </div>
            <div class="scroll" bind:this={scrollContainer}>
                {#if $addressBook.loading}
                    <div class='loading-container'>
                        <Loading />
                    </div>
                {:else if $addressBook.offline}
                    <Offline />
                {:else if $addressBook.failed}
                    <Notice kind="stop" title="Gagal memuat pelanggan" alert>Muat ulang halaman ini.</Notice>
                {:else}
                    <p class='found'>{activeSearch ? `${filtered.length} dari ` : ''}{$addressBook.items.length} pelanggan</p>
                    <div class='address-list'>
                        {#if filtered.length}
                            {#each visible as address (address.id)}
                                <AddressCard
                                    recipient={address}
                                    labelCount={$printSelection.loading ? null : countLabels(address)}
                                    handleEdit={() => dialog = {type: 'edit', address}}
                                    handleSelect={() => dialog = {type: countLabels(address) ? 'senders' : 'select', address}}
                                />
                            {/each}
                            {#if hasMore}
                                <div class="sentinel" use:loadMore={visible.length} aria-hidden="true"></div>
                            {/if}
                        {:else}
                            <p class='no-data'>{activeSearch ? `"${activeSearch}" tidak ditemukan.` : 'Belum ada pelanggan.'}</p>
                        {/if}
                    </div>
                {/if}
            </div>
        </main>
        <aside class:open={params?.panel}>
            <PrintSelection />
        </aside>
    </section>
    <div class="dock pair">
        <button class="button" on:click={() => dialog = {type: 'add'}}><Icon name="user-plus" />Pelanggan baru</button>
        <button class="button primary" aria-label="Lihat daftar print, {labelCount} label" on:click={() => push('/addresses/print-list')}>
            <Icon name="list" />Daftar print <span class="badge">{labelCount}</span>
        </button>
    </div>
</div>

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
        <Customer name={dialog.address.name} phone={dialog.address.phone} address={dialog.address.address} boxed />
        {#if countLabels(dialog.address)}
            <Notice kind="warn" title="Masih ada di daftar print">
                {countLabels(dialog.address)} label tetap tercetak, kecuali dihapus juga dari daftar print.
            </Notice>
        {/if}
        <Notice kind="stop" title="Tidak bisa dikembalikan">Data pelanggan ini terhapus selamanya.</Notice>
    </DeleteDialog>
{:else if dialog}
    <AddressForm
        address={dialog.address}
        isInPrintList={dialog.address && countLabels(dialog.address) > 0}
        onDelete={() => dialog = {type: 'delete', address: dialog.address}}
        onClose={closeDialog}
    />
{/if}

<style>
    .page {
        height: 100%;
        display: flex;
        flex-direction: column;
    }

    section {
        flex: 1;
        min-height: 0;
        display: flex;
    }

    main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
    }

    .find {
        padding: 16px 16px 10px;
        display: flex;
        gap: 8px;
    }

    .search {
        flex: 1;
        min-width: 0;
        position: relative;
    }

    .search input {
        padding-right: 56px;
    }

    /* The browser's own clear button is too small to tap. */
    .search input::-webkit-search-cancel-button {
        display: none;
    }

    .clear {
        position: absolute;
        inset: 1px 1px 1px auto;
        width: 48px;
        padding: 0;
    }

    .scroll {
        flex: 1;
        padding: 0 16px 20px;
        overflow-y: auto;
    }

    .dock {
        padding: 10px 16px;
        border-top: 1px solid var(--line);
        background: #fff;
    }

    .dock .button {
        min-height: 50px;
        padding: 0 6px;
    }

    .new {
        flex: none;
        display: none;
        padding: 0 16px;
    }

    aside {
        width: 22.5rem;
        border-left: 1px solid var(--line);
        background: #fff;
    }

    .loading-container {
        padding: 40px 20px;
        display: flex;
        justify-content: center;
    }

    .address-list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(21.25rem, 100%), 1fr));
        gap: 16px;
    }

    .found {
        margin-bottom: 12px;
        color: var(--muted);
        font-size: 0.875rem;
    }

    .no-data {
        padding: 40px 20px;
        grid-column: 1 / -1;
        color: var(--muted);
        text-align: center;
        overflow-wrap: anywhere;
    }

    .sentinel {
        height: 1px;
        grid-column: 1 / -1;
    }

    @media (min-width: 41.25rem) {
        .find,
        .dock {
            padding-left: 24px;
            padding-right: 24px;
        }

        .scroll {
            padding: 0 24px 24px;
        }
    }

    /* Phones and tablets: the print list is a page of its own. */
    @media (max-width: 68.99rem) {
        aside {
            display: none;
        }

        .open {
            position: fixed;
            inset: 0;
            width: auto;
            border: none;
            display: block;
        }

        /* Keeps its scroll position, but out of reach of the keyboard and screen readers. */
        .page:has(.open) > :global(:not(section)),
        .page:has(.open) main {
            visibility: hidden;
        }
    }

    /* Computers: wide enough for two columns of cards beside the print list. */
    @media (min-width: 69rem) {
        .dock {
            display: none;
        }

        .new {
            display: inline-flex;
        }

        /* The same white bar as under the phone's buttons, so the grey button stands out. */
        .find {
            margin-bottom: 16px;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--line);
            background: #fff;
        }
    }
</style>
