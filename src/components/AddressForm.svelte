<script>
    import {saveAddress} from '../database/addressBook'
    import FormDialog from './FormDialog.svelte'
    import Icon from './Icon.svelte'
    import Notice from './Notice.svelte'

    // The address to edit. Leave it out to add a new one.
    export let address = undefined
    export let isInPrintList = false
    export let onDelete = undefined
    export let onClose

    const draft = {name: '', phone: '', address: '', ...address}
</script>

<FormDialog
    submitLabel="Simpan"
    successMessage={address ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan'}
    onSave={() => saveAddress(draft)}
    {onClose}
>
    <h2>{address ? 'Ubah pelanggan' : 'Pelanggan baru'}</h2>
    <label>Nama<input class="field" bind:value={draft.name} type="text" placeholder="Contoh: Budi Santoso" required></label>
    <label>No. HP<input class="field" bind:value={draft.phone} type="text" inputmode="tel" placeholder="Contoh: 0812-3456-7890" required></label>
    <label>Alamat<textarea class="field" bind:value={draft.address} placeholder="Contoh: Jl. Merdeka No. 12, RT 01/RW 02, Bukit Kecil, Palembang 30135" required></textarea></label>
    {#if isInPrintList}
        <Notice kind="calm" title="Ada di daftar print.">Alamat di sana ikut diperbarui.</Notice>
    {/if}
    <svelte:fragment slot="footer">
        {#if address}
            <button type="button" class="button plain soft-danger" on:click={onDelete}>
                <Icon name="trash-2" />Hapus pelanggan ini
            </button>
        {/if}
    </svelte:fragment>
</FormDialog>
