import { esc } from '../../../shared/htmlUtils.js';

const L = localize('image-field');

export function renderImageField() {
    return `<sl-card class="dropzone">
        <div class="upload-prompt">
            <button type="button" data-click-action="selectImage">
                <sl-icon name="image"></sl-icon>
                ${L`Select image`}
            </button>
            <button type="button" data-click-action="discoverArt" hidden>
                <sl-icon name="search"></sl-icon>
                ${L`Discover art`}
            </button>
        </div>
        <div class="preview" hidden>
            <div class="actions">
                <sl-tooltip content="${esc(L`Remove image`)}">
                    <sl-icon-button
                        class="clear-btn"
                        name="x-lg"
                        label="${esc(L`Remove image`)}"
                        data-click-action="clearImage"
                    ></sl-icon-button>
                </sl-tooltip>
                <sl-tooltip content="${esc(L`Edit popout`)}">
                    <sl-icon-button
                        class="popout-btn"
                        name="layers"
                        label="${esc(L`Edit popout`)}"
                        data-click-action="editPopout"
                    ></sl-icon-button>
                </sl-tooltip>
                <sl-tooltip content="${esc(L`Crop image`)}">
                    <sl-icon-button
                        class="crop-btn"
                        name="scissors"
                        label="${esc(L`Crop image`)}"
                        data-click-action="cropImage"
                    ></sl-icon-button>
                </sl-tooltip>
                <sl-tooltip content="${esc(L`Discover art`)}">
                    <sl-icon-button
                        name="search"
                        label="${esc(L`Discover art`)}"
                        data-click-action="discoverArt"
                        hidden
                    ></sl-icon-button>
                </sl-tooltip>
            </div>
            <sl-tooltip content="${esc(L`Click to change image`)}">
                <div class="preview-container" data-click-action="selectImage">
                    <img class="preview-image" alt="${esc(L`Preview`)}" />
                    <div class="crop-region"></div>
                    <img class="popout-preview" alt="" hidden />
                </div>
            </sl-tooltip>
        </div>
        <input type="file" hidden />
    </sl-card>`;
}
