<script>
    import { Pulse } from 'svelte-loading-spinners';
    export let size = '3'
</script>

<Pulse {size} unit='rem' color="#1d4ed8" duration="1s" />
