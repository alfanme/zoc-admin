<script>
    import {removeFromPrintSelection} from '../database/printSelection'
    import Customer from './Customer.svelte'
    import DeleteDialog from './DeleteDialog.svelte'
    import Notice from './Notice.svelte'
    import SenderForm from './SenderForm.svelte'

    // 'delete' or 'edit'
    export let type
    export let item
    export let onClose
</script>

{#if type === 'edit'}
    <SenderForm {item} title="Ubah label" {onClose} />
{:else}
    <DeleteDialog
        title="Hapus dari daftar print?"
        successMessage="Dihapus dari daftar print"
        onDelete={() => removeFromPrintSelection(item.id)}
        {onClose}
    >
        <Customer {...item.penerima} pengirim={item.pengirim.nama} jumlah={item.jumlah} boxed />
        <Notice kind="calm" title="Data pelanggan tetap tersimpan." />
    </DeleteDialog>
{/if}
