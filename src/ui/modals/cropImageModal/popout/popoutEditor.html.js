const L = localize('popout-editor');

export default
`<div class="popout-view">
    <img alt="" />
    <div class="art-window"></div>
    <canvas class="lifted"></canvas>
    <canvas class="tint"></canvas>
    <div class="brush-cursor" hidden></div>
</div>
<div class="tool-options">
    <ltc-range class="brush-size" data-options="brush" min="2" max="120" value="24"
               label="${L`Brush size`}"></ltc-range>
</div>
<p class="text-muted">
    ${L`Paint over the parts of the art that should appear above the card.`}
</p>`;
