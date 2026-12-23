function percentOf(value, total) {
    return `${value / total * 100}%`;
}

function cssUrl(url) {
    return `url(&quot;${url}&quot;)`;
}

function sourcePlacement(image, crop) {
    return [
        `left: ${percentOf(-crop.xOffset, crop.width)}`,
        `top: ${percentOf(-crop.yOffset, crop.height)}`,
        `width: ${percentOf(image.width, crop.width)}`,
        `height: ${percentOf(image.height, crop.height)}`
    ];
}

export function canRenderPopout(image, crop) {
    return Boolean(image?.imageUrl && image.hasPopmask)
        && image.width > 0 && image.height > 0
        && crop.width > 0 && crop.height > 0;
}

export function popoutHtml(image, crop) {
    const style = [
        ...sourcePlacement(image, crop),
        `background-image: ${cssUrl(image.imageUrl)}`,
        `mask-image: ${cssUrl(image.popmask.imageUrl)}`
    ].join('; ');
    return `<div class="popout"><div style="${style}"></div></div>`;
}
