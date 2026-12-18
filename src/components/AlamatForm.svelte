<script>
    import {saveAddress} from '../database/addressBook'
    import FormDialog from './FormDialog.svelte'
    import Notice from './Notice.svelte'

    // The address to edit. Leave it out to add a new one.
    export let address = undefined
    export let isInPrintList = false
    export let onClose

    const draft = {nama: '', hp: '', alamat: '', ...address}
</script>

<FormDialog
    submitLabel="Simpan"
    successMessage={address ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan'}
    onSave={() => saveAddress(draft)}
    {onClose}
>
    <h2>{address ? 'Ubah pelanggan' : 'Pelanggan baru'}</h2>
    <label>Nama<input class="field" bind:value={draft.nama} type="text" placeholder="Contoh: Budi Santoso" required></label>
    <label>No. HP<input class="field" bind:value={draft.hp} type="text" inputmode="tel" placeholder="Contoh: 0812-3456-7890" required></label>
    <label>Alamat<textarea class="field" bind:value={draft.alamat} placeholder="Contoh: Jl. Merdeka No. 12, RT 01/RW 02, Bukit Kecil, Palembang 30135" required></textarea></label>
    {#if isInPrintList}
        <Notice kind="calm" title="Ada di daftar print.">Alamat di sana ikut diperbarui.</Notice>
    {/if}
</FormDialog>
