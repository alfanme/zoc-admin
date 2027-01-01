<script>
    import {link} from 'svelte-spa-router'
    import {isLogged} from '../database/session'
    import Icon from './Icon.svelte'
</script>

<div>
    <h1>Halaman tidak ditemukan</h1>
    <a class="button" href={$isLogged ? '/addresses' : '/login'} use:link><Icon name="arrow-left" />Kembali</a>
</div>

<style>
    div {
        min-height: 100%;
        padding: 32px;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        gap: 16px;
        text-align: center;
    }
</style>
