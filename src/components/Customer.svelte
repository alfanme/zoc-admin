<script>
    import Address from './Address.svelte'
    import Icon from './Icon.svelte'

    // A customer looks the same everywhere: name, phone, address, sender, in this order.
    export let nama
    export let hp = ''
    export let alamat = ''
    export let pengirim = ''
    // The number of labels to print, shown beside the name. The slot replaces it.
    export let jumlah = 0
    // Cuts a long address after two lines.
    export let short = false
    // Puts the customer in a grey box, for popups.
    export let boxed = false
</script>

<div class="customer" class:boxed>
    <div class="head" class:centered={$$slots.default}>
        <p class="nama">{nama}</p>
        <slot>
            {#if jumlah}
                <span class="jumlah">{jumlah} label</span>
            {/if}
        </slot>
    </div>
    {#if hp}
        <p class="line hp"><Icon name="phone" /><span>{hp}</span></p>
    {/if}
    {#if alamat}
        <div class="line">
            <Icon name="map-pin" />
            {#if short}
                <Address {alamat} {nama} />
            {:else}
                <p>{alamat}</p>
            {/if}
        </div>
    {/if}
    {#if pengirim}
        <p class="line"><Icon name="store" /><span>Pengirim: <b>{pengirim}</b></span></p>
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

    .nama {
        min-width: 0;
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.25;
    }

    .jumlah {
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

    .hp {
        color: var(--ink);
        font-weight: 500;
        font-variant-numeric: tabular-nums;
    }

    b {
        color: var(--ink);
        font-weight: 600;
    }
</style>
