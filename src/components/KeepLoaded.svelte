<script>
    import {onMount} from 'svelte'
    import {addressBook} from '../database/addressBook'
    import {printSelection} from '../database/printSelection'

    // Firestore bills every document again each time a list is reopened, so both stay
    // open while this is mounted instead of closing with each page.
    onMount(() => {
        const stopAddressBook = addressBook.subscribe(() => {})
        const stopPrintSelection = printSelection.subscribe(() => {})
        return () => {
            stopAddressBook()
            stopPrintSelection()
        }
    })
</script>
