const L = localize('crop-image-modal');

export default
`<div class="crop-tabs" ltc-scope>
    <ltc-tabs publish="crop-image">
        <ltc-tab value="edit" active>${L`Crop`}</ltc-tab>
        <ltc-tab value="popout">${L`Popout`}</ltc-tab>
        <ltc-tab value="preview">${L`Preview`}</ltc-tab>
    </ltc-tabs>
    <ltc-router subscribe="crop-image">
        <ltc-view value="edit" active>
            <div class="modal-body">
                <cm-crop-image-toolbox></cm-crop-image-toolbox>
                <cm-crop-image-editor></cm-crop-image-editor>
            </div>
        </ltc-view>
        <ltc-view value="popout">
            <div class="modal-body">
                <cm-popout-toolbox></cm-popout-toolbox>
                <cm-popout-editor></cm-popout-editor>
            </div>
        </ltc-view>
        <ltc-view value="preview">
            <div class="modal-body">
                <div class="preview-container"></div>
            </div>
        </ltc-view>
    </ltc-router>
</div>`;
