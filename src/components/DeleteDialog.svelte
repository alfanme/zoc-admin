<script>
    import FormDialog from './FormDialog.svelte'

    export let title
    export let submitLabel = 'Hapus'
    export let successMessage
    export let onDelete
    export let onClose
</script>

<FormDialog
    {submitLabel}
    busyLabel="Menghapus..."
    {successMessage}
    errorMessage="Gagal menghapus. Coba lagi."
    danger
    onSave={onDelete}
    {onClose}
>
    <h2>{title}</h2>
    <slot />
</FormDialog>
