<script>
    import Customer from './Customer.svelte'
    import PrintItemButtons from './PrintItemButtons.svelte'
    import PrintItemCounter from './PrintItemCounter.svelte'

    export let data
    export let onOpen
</script>

<div class="card">
    <Customer {...data.penerima} pengirim={data.pengirim.nama} short>
        <PrintItemCounter item={data} />
    </Customer>
    <PrintItemButtons item={data} {onOpen} />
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
