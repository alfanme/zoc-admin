<script>
    import {pop, replace} from 'svelte-spa-router'
    import Icon from './Icon.svelte'

    export let title

    // A page opened from a bookmark has nothing to go back to.
    const goBack = () => history.length > 1 ? pop() : replace('/addresses')
</script>

<header>
    <button class="button back" aria-label="Kembali" on:click={goBack}>
        <Icon name="arrow-left" /><span>Kembali</span>
    </button>
    <div>
        <h2>{title}</h2>
        <slot />
    </div>
</header>

<style>
    header {
        min-height: 66px;
        padding: 10px 16px;
        border-bottom: 1px solid var(--line);
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 10px;
        background: #fff;
        text-align: center;
    }

    .back {
        justify-self: start;
        padding: 0 14px;
    }

    /* Phones have room for the icon only; "aria-label" keeps the name. */
    @media (max-width: 41.24rem) {
        .back {
            width: 46px;
            padding: 0;
        }

        .back :global(svg) {
            width: 1.375rem;
            height: 1.375rem;
        }

        span {
            display: none;
        }
    }

    @media (min-width: 41.25rem) {
        header {
            padding: 10px 24px;
        }
    }
</style>
