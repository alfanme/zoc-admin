<script>
    import {logOut} from '../database/session'
    import Icon from './Icon.svelte'

    let failed = false

    const handleLogout = async () => {
        failed = false
        try {
            await logOut()
        } catch (error) {
            console.error(error)
            failed = true
        }
    }
</script>

<div>
    <nav>
        <h1>ZOC Admin</h1>
        {#if failed}
            <p role="alert">Gagal keluar. Coba lagi.</p>
        {/if}
        <button class="button plain" on:click={handleLogout}><Icon name="log-out" />Keluar</button>
    </nav>
</div>

<style>
    div {
        padding: 10px 24px;
        border-bottom: 1px solid var(--line);
        background: #fff;
    }

    nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
    }

    p {
        color: var(--red-hover);
        font-size: 0.875rem;
    }

    @media screen and (max-width: 680px) {
        div {
            padding: 10px 16px;
        }
    }
</style>
