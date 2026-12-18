<script module>
    import {toast} from 'svelte-sonner'

    let layer

    // An open dialog covers everything except what was put on top after it.
    export const raiseToasts = () => {
        layer?.hidePopover?.()
        layer?.showPopover?.()
    }

    // Works from anywhere in the app. The type is 'success' or 'error'.
    export const showToast = (type, message) => {
        raiseToasts()
        if (type === 'error') toast.error(message, {duration: 6000})
        else toast[type](message)
    }

    export const clearToasts = () => toast.dismiss()
</script>

<script>
    import {Toaster} from 'svelte-sonner'
</script>

<div bind:this={layer} popover="manual">
    <Toaster position="top-center" richColors containerAriaLabel="Notifikasi" />
</div>

<style>
    /* The toasts position themselves, so the layer only has to stay out of the way. */
    div {
        width: 0;
        height: 0;
        border: none;
        background: none;
        overflow: visible;
    }

    @media print {
        div {
            display: none;
        }
    }
</style>
