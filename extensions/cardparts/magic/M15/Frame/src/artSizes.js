const PUMA = {
    width: 375,
    height: 264,
    mask: 'puma.png',
    expanded: true,
    pumaTypeBar: true
};

export default {
    standard: { width: 316, height: 223, mask: 'standard.png' },
    frameless: { width: 343, height: 471, mask: 'borderless.png', expanded: true },
    borderless: { width: 375, height: 467, mask: 'borderless.png', expanded: true },
    puma: { ...PUMA },
    mutate: { width: 316, height: 334, mask: 'mutate.png' },
    pumaMutate: { ...PUMA, height: 334, mask: 'puma_mutate.png' },
    spacecraft: { width: 375, height: 467, mask: 'spacecraft.png', expanded: true },
};
