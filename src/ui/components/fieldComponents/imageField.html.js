import { esc } from '../../../shared/htmlUtils.js';

const L = localize('image-field');

export function renderImageField() {
    return `<ltc-card class="dropzone">
        <div class="upload-prompt">
            <button type="button" data-click-action="selectImage">
                <ltc-icon name="image"></ltc-icon>
                ${L`Select image`}
            </button>
            <button type="button" data-click-action="discoverArt" hidden>
                <ltc-icon name="search"></ltc-icon>
                ${L`Discover art`}
            </button>
        </div>
        <div class="preview" hidden>
            <div class="actions">
                <ltc-tooltip content="${esc(L`Remove image`)}">
                    <ltc-button
                        variant="icon"
                        class="clear-btn"
                        aria-label="${esc(L`Remove image`)}"
                        data-click-action="clearImage"
                    ><ltc-icon name="x-lg"></ltc-icon></ltc-button>
                </ltc-tooltip>
                <ltc-tooltip content="${esc(L`Crop image`)}">
                    <ltc-button
                        variant="icon"
                        class="crop-btn"
                        aria-label="${esc(L`Crop image`)}"
                        data-click-action="cropImage"
                    ><ltc-icon name="scissors"></ltc-icon></ltc-button>
                </ltc-tooltip>
            </div>
            <ltc-tooltip content="${esc(L`Click to change image`)}">
                <div class="preview-container" data-click-action="selectImage">
                    <img class="preview-image" alt="${esc(L`Preview`)}" />
                    <div class="crop-region"></div>
                    <img class="popout-preview" alt="" hidden />
                </div>
            </ltc-tooltip>
        </div>
        <input type="file" hidden />
    </ltc-card>`;
}
