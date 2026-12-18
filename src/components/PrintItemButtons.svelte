<script>
    import Icon from './Icon.svelte'

    export let item
    // Called with 'delete' or 'edit'.
    export let onOpen

    $: label = `${item.penerima.nama}, pengirim ${item.pengirim.nama}`
</script>

<div class="pair">
    <button type="button" class="button soft-danger" aria-label="Hapus {label}, dari daftar print" on:click={() => onOpen('delete')}>
        <Icon name="trash-2" />Hapus
    </button>
    <button type="button" class="button" aria-label="Ubah label {label}" on:click={() => onOpen('edit')}>
        <Icon name="square-pen" />Ubah
    </button>
</div>
