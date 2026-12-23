const L = localize('crop-image-modal');

export default
`<sl-tab-group>
    <sl-tab slot="nav" panel="edit">${L`Crop`}</sl-tab>
    <sl-tab slot="nav" panel="popout">${L`Popout`}</sl-tab>
    <sl-tab slot="nav" panel="preview">${L`Preview`}</sl-tab>

    <sl-tab-panel name="edit">
        <div class="modal-body">
            <cm-crop-image-toolbox></cm-crop-image-toolbox>
            <cm-crop-image-editor></cm-crop-image-editor>
        </div>
    </sl-tab-panel>
    <sl-tab-panel name="popout">
        <div class="modal-body">
            <cm-popout-toolbox></cm-popout-toolbox>
            <cm-popout-editor></cm-popout-editor>
        </div>
    </sl-tab-panel>
    <sl-tab-panel name="preview">
        <div class="modal-body">
            <div class="preview-container"></div>
        </div>
    </sl-tab-panel>
</sl-tab-group>`;
