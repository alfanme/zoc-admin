<script>
    import {logIn, loginErrorMessage} from '../database/session'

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

<div>
    <form on:submit|preventDefault={handleLogin}>
        <h1>ZOC [Admin App]</h1>
        <label for="email">Email</label>
        <input id="email" bind:value={email} type="email" autocomplete="username" required>
        <label for="password">Kata sandi</label>
        <input id="password" bind:value={password} type="password" autocomplete="current-password" required>
        <button disabled={isLoggingIn}>{isLoggingIn ? 'Masuk...' : 'Masuk'}</button>
        {#if loginFailedMessage}
            <p role="alert">{loginFailedMessage}</p>
        {/if}
    </form>
</div>

<style>
    div {
        width: 100%;
        height: 100%;
        display: flex;
    }

    h1 {
        text-align: center;
        margin-bottom: 50px;
        font-size: 25px;
    }

    p {
        text-align: center;
        margin-top: 20px;
        color: red;
    }

    form {
        width: 300px;
        margin: auto;
        display: flex;
        flex-direction: column;
    }

    @media screen and (max-width: 680px) {
        form {
            width: calc(100% - 100px);
        }
    }

    label {
        margin-bottom: 5px;
    }

    input {
        height: 50px;
        width: 100%;
        border: 1px solid #ccc;
        outline: none;
        border-radius: 10px;
        padding: 0 15px;
        line-height: 1.5;
    }

    @media screen and (max-width: 680px) {
        input {
            padding: 0 10px;
            font-size: 14px;
            margin-bottom: 10px;
            border-radius: 7.5px;
        }
    }

    input:hover {
        border: 1px solid #eee;
    }

    input:focus {
        box-shadow: 0 0 0 3px #4088FF;
    }

    button {
        width: 100%;
        height: 50px;
        margin: 0;
        margin-top: 5px;
        border: none;
        border-radius: 0;
        outline: none;
        color: #fff;
        background: #4088FF;
        cursor: pointer;
        transition: all 0.3s ease;
        border-radius: 10px;
    }

    @media screen and (max-width: 680px) {
        button {
            font-size: 16px;
            border-radius: 7.5px;
        }
    }

    button:hover, button:active {
        background: #eee;
        color: #4088FF;
    }
</style>