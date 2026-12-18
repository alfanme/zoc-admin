<script>
    import FormDialog from './FormDialog.svelte'

    export let title
    export let onDelete
    export let onClose
</script>

<FormDialog
    submitLabel="Hapus"
    busyLabel="Menghapus..."
    errorMessage="Gagal menghapus. Coba lagi."
    accent="red"
    onSave={onDelete}
    {onClose}
>
    <h1>{title}</h1>
    <div>
        <slot />
    </div>
</FormDialog>

<style>
    div {
        line-height: 1.5;
        overflow-wrap: anywhere;
    }

    div :global(.note) {
        margin-top: 15px;
    }
</style>
