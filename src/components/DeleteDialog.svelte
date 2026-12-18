<script>
    import FormDialog from './FormDialog.svelte'

    export let title
    export let successMessage
    export let onDelete
    export let onClose
</script>

<FormDialog
    submitLabel="Hapus"
    busyLabel="Menghapus..."
    {successMessage}
    errorMessage="Gagal menghapus. Coba lagi."
    danger
    onSave={onDelete}
    {onClose}
>
    <h1>{title}</h1>
    <div>
        <slot />
    </div>
</FormDialog>

<style>
    div :global(.note) {
        margin-top: 16px;
    }
</style>
