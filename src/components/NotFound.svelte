<script>
    import {link} from 'svelte-spa-router'
    import {isLogged} from '../database/session'
</script>

<div>
    <h1>Halaman tidak ditemukan</h1>
    <a href={$isLogged ? '/alamat' : '/login'} use:link>Kembali</a>
</div>

<style>
    div {
        width: 100%;
        height: 100vh;
        text-align: center;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
    }

    h1 {
        margin-bottom: 50px;
        font-size: 30px;
    }

    a {
        color: blue;
    }

    a:hover {
        text-decoration: underline;
    } 
</style>