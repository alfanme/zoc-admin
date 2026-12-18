<script>
    import Icon from './Icon.svelte'

    // 'stop' cannot be undone or went wrong, 'warn' needs attention, 'calm' reassures.
    export let kind
    export let title
    // Read aloud by screen readers as soon as it appears.
    export let alert = false

    const icons = {stop: 'circle-alert', warn: 'triangle-alert', calm: 'info'}
</script>

<div class={kind} role={alert ? 'alert' : undefined}>
    <Icon name={icons[kind]} />
    <p>
        <b>{title}</b>
        {#if $$slots.default}
            <br><slot />
        {/if}
    </p>
</div>

<style>
    div {
        padding: 12px 14px;
        border: 1px solid;
        border-radius: 10px;
        display: flex;
        gap: 10px;
        font-size: 0.875rem;
    }

    div :global(svg) {
        width: 1.25rem;
        height: 1.25rem;
        margin-top: 1px;
    }

    b {
        font-weight: 600;
    }

    .stop {
        color: var(--red-hover);
        border-color: var(--red-tint-active);
        background: var(--red-tint);
    }

    .warn {
        color: #78350f;
        border-color: #fde68a;
        background: #fffbeb;
    }

    .calm {
        color: var(--muted);
        border-color: var(--line);
        background: #fff;
    }

    .calm b {
        font-weight: 500;
    }
</style>
