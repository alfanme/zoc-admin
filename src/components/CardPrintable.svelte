<script>
    export let data
    export let tintColor
</script>

<div style="--tint-color: {tintColor}">
    <p class="bold underline">PENERIMA</p>
    <p class="bold">{data.recipient.name}</p>
    <p class="bold">Hp. {data.recipient.phone}</p>
    <p>{data.recipient.address}</p>
    <br>
    <p class="bold underline">PENGIRIM</p>
    <p class="bold">{data.sender.name}</p>
    <p>{data.sender.phone}</p>
    <p>{data.sender.details}</p>
</div>

<style>
    div {
        width: 100%;
        max-width: calc(10.5cm - 40px);
        height: auto;
        margin: 0;
        padding: 20px;
        background: #fff;
        border: 1px solid var(--tint-color);
        /* The blank line between the two parts keeps its height on paper. */
        font-size: 16px;
        line-height: normal;
    }

    p {
        color: var(--tint-color);
        font-size: 14px;
        line-height: 1.5;
        text-transform: uppercase;
    }

    .bold {
        font-weight: bold;
    }

    .underline {
        text-decoration: underline;
    }
</style>