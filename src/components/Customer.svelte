<script>
    import Address from './Address.svelte'
    import Icon from './Icon.svelte'

    // A customer looks the same everywhere: name, phone, address, sender, in this order.
    export let name
    export let phone = ''
    export let address = ''
    export let sender = ''
    // The number of labels to print, shown beside the name. The slot replaces it.
    export let amount = 0
    // Cuts a long address after two lines.
    export let short = false
    // Puts the customer in a grey box, for popups.
    export let boxed = false
</script>

<div class="customer" class:boxed>
    <div class="head" class:centered={$$slots.default}>
        <p class="name">{name}</p>
        <slot>
            {#if amount}
                <span class="amount">{amount} label</span>
            {/if}
        </slot>
    </div>
    {#if phone}
        <p class="line phone"><Icon name="phone" /><span>{phone}</span></p>
    {/if}
    {#if address}
        <div class="line">
            <Icon name="map-pin" />
            {#if short}
                <Address {address} {name} />
            {:else}
                <p>{address}</p>
            {/if}
        </div>
    {/if}
    {#if sender}
        <p class="line"><Icon name="store" /><span>Pengirim: <b>{sender}</b></span></p>
    {/if}
</div>

<style>
    .customer {
        min-width: 0;
        display: grid;
        gap: 9px;
        overflow-wrap: anywhere;
    }

    .boxed {
        padding: 16px;
        border-radius: 10px;
        background: var(--grey);
    }

    .head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
    }

    .centered {
        align-items: center;
    }

    @media (max-width: 17rem) {
        .centered {
            flex-wrap: wrap;
        }
    }

    .name {
        min-width: 0;
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.25;
    }

    .amount {
        flex: none;
        padding: 6px 10px;
        border-radius: 20px;
        color: var(--blue-hover);
        background: var(--tint-hover);
        font-size: 0.875rem;
        font-weight: 600;
        line-height: 1;
    }

    .line {
        min-width: 0;
        display: flex;
        gap: 10px;
        color: var(--muted);
    }

    .line :global(svg) {
        width: 1.0625rem;
        height: 1.0625rem;
        margin-top: 0.1875rem;
        color: var(--icon);
    }

    .phone {
        color: var(--ink);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
    }

    b {
        color: var(--ink);
        font-weight: 600;
    }
</style>
