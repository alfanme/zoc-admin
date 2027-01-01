<script>
    import {cutWords} from './cutWords'

    export let address
    export let name

    let isOpen = false

    // Shows two lines. CSS alone can cut the text, but not at a whole word with the button
    // following it in the same sentence.
    const twoLines = (node, [text]) => {
        const [shown, button] = node.children
        const fits = () => node.offsetHeight <= parseFloat(getComputedStyle(node).lineHeight) * 2 + 3

        const fill = () => {
            node.style.maxHeight = 'none'
            node.style.overflow = 'visible'
            shown.textContent = text
            button.hidden = !isOpen
            if (isOpen || fits()) return

            button.hidden = false
            shown.textContent = cutWords(text, shorter => {
                shown.textContent = shorter
                return fits()
            })
        }

        let width
        const observer = new ResizeObserver(() => {
            if (node.offsetWidth === width) return
            width = node.offsetWidth
            fill()
        })

        // Measuring every address at once freezes a list of thousands, so this waits until one
        // is about to be seen. Until then it shows two plain lines, which take the same room.
        const seen = new IntersectionObserver(([{isIntersecting}]) => {
            if (isIntersecting) observer.observe(node)
            else observer.unobserve(node)
        }, {scrollMargin: '300px'})
        seen.observe(node)
        shown.textContent = text

        return {
            update: ([newText]) => {
                text = newText
                fill()
            },
            destroy: () => {
                seen.disconnect()
                observer.disconnect()
            },
        }
    }
</script>

<div>
    <p use:twoLines={[address, isOpen]}>
        <span></span>
        <button
            hidden
            type="button"
            aria-expanded={isOpen}
            aria-label="{isOpen ? 'Ringkas alamat' : 'Lihat alamat lengkap'} {name}"
            on:click={() => isOpen = !isOpen}
        >{isOpen ? 'Ringkas' : 'Selengkapnya'}</button>
    </p>
</div>

<style>
    /* Short addresses take two lines as well, so every card is equally tall. */
    div {
        flex: 1;
        min-width: 0;
        min-height: 3em;
    }

    p {
        max-height: 3em;
        overflow: hidden;
    }

    button {
        position: relative;
        border: none;
        color: var(--blue);
        background: none;
        font-size: 0.875rem;
        font-weight: 600;
        line-height: 1.4;
        cursor: pointer;
    }

    /* A finger needs more room than the word itself takes. */
    button::after {
        content: '';
        position: absolute;
        inset: -12px -10px;
    }

    button:focus-visible {
        outline: none;
        color: #fff;
        background: var(--blue-focus);
    }
</style>
