const L = localize('crop-image-modal');

export default
`<div class="crop-container">
    <img alt="" draggable="false" />
    <div class="crop-box">
        <div
            class="edge vertical"
            style="top: -4px">
            <div></div>
        </div>
        <div
            class="edge vertical"
            style="bottom: -3px">
            <div></div>
        </div>
        <div
            class="edge horizontal"
            style="left: -4px">
            <div></div>
        </div>
        <div
            class="edge horizontal"
            style="right: -3px">
            <div></div>
        </div>
        <div class="corner"
             style="top: -4px; left: -4px"></div>
        <div class="corner"
             style="top: -4px; right: -4px"></div>
        <div class="corner"
             style="bottom: -4px; left: -4px"></div>
        <div class="corner"
             style="bottom: -4px; right: -4px"></div>
    </div>
</div>
<div class="info-container">
    <div class="image-info"></div>
    <div class="crop-info">
        <div>
            <span>${L`crop`}&nbsp;</span>
            <cm-inline-input data-crop-key="width"></cm-inline-input>
            <span>x</span>
            <cm-inline-input data-crop-key="height"></cm-inline-input>
            <span>, </span>
        </div>
        <div>
            <span>x+</span>
            <cm-inline-input data-crop-key="xOffset"></cm-inline-input>
            <span>&nbsp;y+</span>
            <cm-inline-input data-crop-key="yOffset"></cm-inline-input>
        </div>
    </div>
</div>`;
