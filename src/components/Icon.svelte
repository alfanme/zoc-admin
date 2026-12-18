<script>
    import icons from './icons'

    export let name
</script>

<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{@html icons[name]}</svg>

<style>
    svg {
        width: 1.125rem;
        height: 1.125rem;
        flex: none;
    }
</style>
