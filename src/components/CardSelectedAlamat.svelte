<script>
    import Customer from './Customer.svelte'
    import Icon from './Icon.svelte'

    export let data
    export let handleDelete
</script>

<div class="card">
    <Customer {...data.penerima} pengirim={data.pengirim.nama} jumlah={data.jumlah} short />
    <button class="button soft-danger" aria-label="Hapus {data.penerima.nama}, pengirim {data.pengirim.nama}, dari daftar print" on:click={handleDelete}>
        <Icon name="trash-2" />Hapus
    </button>
</div>

<style>
    .card {
        margin-bottom: 16px;
        padding: 18px 16px 16px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: grid;
        gap: 16px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }
</style>
