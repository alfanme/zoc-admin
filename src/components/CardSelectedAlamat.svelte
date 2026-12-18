<script>
    export let data
    export let handleDelete
</script>

<div class="card">
    <button class="button soft-danger" aria-label="Hapus {data.penerima.nama} dari daftar print" on:click={handleDelete}>
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-x"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
    </button>
    <div class="text-wrapper">
        <p class='penerima'>{data.penerima.nama}</p>
        <p>Pengirim: {data.pengirim.nama}</p>
    </div>
    <div>
        <p class='jumlah'>{data.jumlah}</p>
    </div>
</div>

<style>
    .card {
        margin-bottom: 16px;
        padding: 16px;
        border: 1px solid var(--line);
        border-radius: 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        background: #fff;
        box-shadow: 0 1px 2px rgba(16, 24, 40, 0.05);
    }

    .text-wrapper {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        color: var(--muted);
    }

    .penerima,
    .jumlah {
        color: var(--ink);
        font-size: 1rem;
        font-weight: 600;
    }
</style>
