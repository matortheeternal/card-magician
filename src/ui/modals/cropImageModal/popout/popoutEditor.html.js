const L = localize('popout-editor');

export default
`<div class="popout-view">
    <div class="popout-stage">
        <img alt="" />
        <div class="art-window"></div>
        <canvas class="lifted"></canvas>
        <canvas class="tint"></canvas>
    </div>
    <div class="brush-cursor" hidden></div>
    <div class="refining-overlay" hidden>
        <ltc-progress-bar indeterminate></ltc-progress-bar>
        <strong>${L`Refining…`}</strong>
    </div>
</div>
<div class="tool-options">
    <ltc-range class="brush-size" data-options="brush" min="2" max="120" value="24"
               label="${L`Brush size`}"></ltc-range>
    <small class="zoom-level"></small>
</div>
<p class="text-muted">
    ${L`Paint roughly over the parts of the art that should appear above the card.`}
    ${L`Refine fits your paint to the edges of the art.`}
    ${L`Scroll to zoom, and hold Space or the middle mouse button to pan.`}
</p>`;
