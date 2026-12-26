const L = localize('display-card');

export default
`<div class="card-viewport">
    <div class="card-canvas">
        <cm-card></cm-card>
    </div>
</div>
<div class="buttons-container" hidden>
    <ltc-button data-click-action="flip" hidden>
        <ltc-icon name="arrow-repeat"></ltc-icon>
        <span>${L`Turn over`}</span>
    </ltc-button>
    <ltc-button data-click-action="rotate" hidden>
        <ltc-icon name="arrow-clockwise"></ltc-icon>
        <span>${L`Rotate`}</span>
    </ltc-button>
</div>
<cm-card-properties></cm-card-properties>`;
