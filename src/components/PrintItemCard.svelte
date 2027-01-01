<script>
    import Customer from './Customer.svelte'
    import PrintItemButtons from './PrintItemButtons.svelte'
    import PrintItemCounter from './PrintItemCounter.svelte'

    export let item
    export let onOpen
</script>

<div class="card">
    <Customer {...item.recipient} sender={item.sender.name} short>
        <PrintItemCounter {item} />
    </Customer>
    <PrintItemButtons {item} {onOpen} />
</div>

<style>
    .card {
        padding: 18px 16px 16px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: grid;
        gap: 16px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }
</style>
