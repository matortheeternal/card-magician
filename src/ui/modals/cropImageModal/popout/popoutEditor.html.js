const L = localize('popout-editor');

export default
`<div class="popout-view">
    <div class="popout-stage">
        <img alt="" draggable="false" />
        <div class="art-window"></div>
        <canvas class="lifted"></canvas>
        <canvas class="tint"></canvas>
    </div>
    <div class="brush-cursor" hidden></div>
    <small class="zoom-level"></small>
    <div class="refining-overlay" hidden>
        <ltc-progress-bar indeterminate></ltc-progress-bar>
        <strong>${L`Refining…`}</strong>
    </div>
</div>
<p class="text-muted">
    ${L`Paint roughly over the parts of the art that should appear above the card.`}
    ${L`Refine fits your paint to the edges of the art.`}
    ${L`Scroll to zoom, and drag with Space or the middle button held to pan.`}
</p>`;
