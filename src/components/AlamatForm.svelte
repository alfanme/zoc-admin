<script>
    import {saveAddress} from '../database/addressBook'
    import FormDialog from './FormDialog.svelte'

    // The address to edit. Leave it out to add a new one.
    export let address = undefined
    export let onClose

    const draft = {nama: '', hp: '', alamat: '', ...address}
</script>

<FormDialog
    submitLabel="Simpan"
    successMessage={address ? 'Pelanggan diperbarui' : 'Pelanggan ditambahkan'}
    onSave={() => saveAddress(draft)}
    {onClose}
>
    <h1>{address ? 'Ubah pelanggan' : 'Pelanggan baru'}</h1>
    <input class="field" bind:value={draft.nama} type="text" placeholder="Nama" required>
    <input class="field" bind:value={draft.hp} type="text" placeholder="No. HP" required>
    <textarea class="field" bind:value={draft.alamat} placeholder='Alamat' required></textarea>
</FormDialog>
