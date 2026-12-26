const L = localize('crop-image-modal');

export default
`<ltc-tooltip placement="left">
    <ltc-button variant="icon" data-click-action="toggleAspectRatioLock">
        <ltc-icon></ltc-icon>
    </ltc-button>
</ltc-tooltip>
<ltc-tooltip content="${L`Reset crop`}" placement="left">
    <ltc-button
        variant="icon"
        aria-label="${L`Reset crop`}"
        data-click-action="resetCrop"
    ><ltc-icon name="arrow-counterclockwise"></ltc-icon></ltc-button>
</ltc-tooltip>
<ltc-tooltip content="${L`Crop to image size`}" placement="left">
    <ltc-button
        variant="icon"
        aria-label="${L`Crop to image size`}"
        data-click-action="cropToImageSize"
    ><ltc-icon name="arrows-fullscreen"></ltc-icon></ltc-button>
</ltc-tooltip>
<ltc-tooltip content="${L`Center crop horizontally`}" placement="left">
    <ltc-button
        variant="icon"
        aria-label="${L`Center crop horizontally`}"
        data-click-action="centerCropHorizontally"
    ><ltc-icon name="align-center"></ltc-icon></ltc-button>
</ltc-tooltip>
<ltc-tooltip content="${L`Center crop vertically`}" placement="left">
    <ltc-button
        variant="icon"
        aria-label="${L`Center crop vertically`}"
        data-click-action="centerCropVertically"
    ><ltc-icon name="align-middle"></ltc-icon></ltc-button>
</ltc-tooltip>`;
