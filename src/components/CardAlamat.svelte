<script>
    import Icon from './Icon.svelte'

    export let penerima
    export let handleDelete
    export let handleEdit
    export let handleSelect
</script>

<div class='card'>
    <div class="text-wrapper">
        <p class='nama'>{penerima.nama}</p>
        <p>Hp. {penerima.hp}</p>
        <p>{penerima.alamat}</p>
    </div>

    <div class='buttons-wrapper'>
        <button on:click={handleDelete} class='button soft-danger delete' aria-label='Hapus {penerima.nama}'>
            <Icon name="trash-2" />
        </button>
        <button on:click={handleEdit} class='button edit' aria-label='Ubah {penerima.nama}'>
            <Icon name="square-pen" />
            <span>Ubah</span>
        </button>
        <button on:click={handleSelect} class='button primary print' aria-label='Tambah print, {penerima.nama}'>
            <Icon name="list-plus" />
            <span>Tambah print</span>
        </button>
    </div>
</div>

<style>
    .card {
        padding: 18px 16px 16px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }

    p {
        display: -webkit-box;
        -webkit-line-clamp: 4;
        -webkit-box-orient: vertical;
        overflow: hidden;
        overflow-wrap: anywhere;
        color: var(--muted);
    }

    .nama {
        color: var(--ink);
        font-size: 1rem;
        font-weight: 600;
    }

    .buttons-wrapper {
        margin-top: auto;
        display: grid;
        grid-template-columns: 46px 1fr 1.6fr;
        gap: 8px;
    }

    .print {
        padding: 0 6px;
    }
</style>
