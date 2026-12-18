<script>
    import {onMount} from 'svelte'
    import {addressBook} from '../database/addressBook'

    // Firestore bills every address again each time the list is reopened, so it stays
    // open while this is mounted instead of closing with each page.
    onMount(() => addressBook.subscribe(() => {}))
</script>
