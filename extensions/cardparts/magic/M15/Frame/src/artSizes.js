const PUMA = {
    width: 375,
    height: 285,
    mask: 'puma.webp',
    expanded: true,
    pumaTypeBar: true,
    sideBlend: true
};

export default {
    standard: { width: 316, height: 223, mask: 'standard.webp' },
    frameless: { width: 343, height: 471, mask: 'borderless.webp', expanded: true },
    borderless: { width: 375, height: 467, mask: 'borderless.webp', expanded: true },
    puma: { ...PUMA },
    mutate: { width: 316, height: 334, mask: 'mutate.webp' },
    pumaMutate: { ...PUMA, height: 348, mask: 'puma_mutate.webp' },
    spacecraft: { width: 375, height: 467, mask: 'spacecraft.webp', expanded: true },
};
