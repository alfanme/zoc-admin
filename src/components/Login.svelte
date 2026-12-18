<script>
    import {logIn, loginErrorMessage} from '../database/session'
    import Notice from './Notice.svelte'
    import Icon from './Icon.svelte'

    let email
    let password

    let loginFailedMessage = ''
    let isLoggingIn = false

    const handleLogin = async () => {
        isLoggingIn = true
        loginFailedMessage = ''
        try {
            await logIn(email, password)
        } catch (error) {
            console.error(error)
            loginFailedMessage = loginErrorMessage(error)
        }
        isLoggingIn = false
    }
</script>

<div class="page">
    <form on:submit|preventDefault={handleLogin}>
        <h1>ZOC Admin</h1>
        <label for="email">Email</label>
        <input class="field" id="email" bind:value={email} type="email" placeholder="Masukkan email" autocomplete="username" required>
        <label for="password">Kata sandi</label>
        <input class="field" id="password" bind:value={password} type="password" placeholder="Masukkan kata sandi" autocomplete="current-password" required>
        <button class="button primary" class:busy={isLoggingIn} disabled={isLoggingIn}>
            {#if isLoggingIn}
                <span class="spinner"></span>Masuk...
            {:else}
                <Icon name="log-in" />Masuk
            {/if}
        </button>
        {#if loginFailedMessage}
            <div class="error"><Notice kind="stop" title={loginFailedMessage} alert /></div>
        {/if}
    </form>
</div>

<style>
    .page {
        min-height: 100%;
        padding: 32px;
        display: flex;
    }

    form {
        width: 100%;
        max-width: 320px;
        margin: auto;
        display: flex;
        flex-direction: column;
    }

    h1 {
        margin-bottom: 16px;
        text-align: center;
    }

    label {
        margin-bottom: 6px;
    }

    input {
        margin-bottom: 16px;
    }

    .error {
        margin-top: 16px;
    }
</style>
