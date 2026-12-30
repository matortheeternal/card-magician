const NEGATIVE_PREFIX = /^[−-]/;

const SHIELD_STYLE = 'display: inline-block; width: 100%; height: 100%; '
    + 'vertical-align: top';

const SHIELD_SHAPES = {
    plus: {
        y: 12,
        path: 'M16.613,20.89c-6.837,0.01 -11.311,-0.51 -16.613,-2.15'
            + 'c2.705,-2.67 3.658,-7.09 1.675,-12.61l15.265,-6.13l15.265,6.13'
            + 'c-1.983,5.52 -1.03,9.94 1.675,12.61c-5.386,1.66 -9.918,2.18 -16.94,2.15'
            + 'l-0.327,-0Zm0.336,-2l-0.131,-0c-0.076,-0 -0.146,0.01 -0.21,0.02l0,-0.02'
            + 'c-5.387,0.01 -9.254,-0.32 -13.278,-1.3c1.443,-2.68 1.883,-6.18 0.802,-10.3'
            + 'l12.808,-5.14l12.808,5.14c-1.081,4.12 -0.641,7.62 0.801,10.3'
            + 'c-4.103,1 -8.044,1.32 -13.6,1.3Z'
    },
    zero: {
        y: 10.7,
        path: 'M34,2.222c-4.533,5.471 -4.44,11.07 0,16.787'
            + 'c-11.157,1.58 -22.351,1.616 -34,0c4.03,-5.536 4.206,-11.129 0,-16.787'
            + 'c11.467,-1.947 22.656,-1.865 34,-0Zm-3.479,1.501'
            + 'c-1.284,2.252 -1.896,4.527 -1.886,6.808'
            + 'c0.009,2.278 0.642,4.584 1.924,6.903'
            + 'c-8.947,1.028 -17.943,1.041 -27.213,-0.017'
            + 'c2.357,-4.527 2.422,-9.087 -0.019,-13.685'
            + 'c9.144,-1.272 18.132,-1.23 27.194,-0.009l0,0Z'
    },
    minus: {
        y: 9.2,
        path: 'M16.613,0.001c-6.837,-0.01 -11.311,0.51 -16.613,2.15'
            + 'c2.705,2.67 3.658,7.09 1.675,12.61l15.265,6.13l15.265,-6.13'
            + 'c-1.983,-5.52 -1.03,-9.94 1.675,-12.61'
            + 'c-5.386,-1.66 -9.918,-2.18 -16.94,-2.15'
            + 'l-0.327,0Zm0.336,2l-0.131,0c-0.076,0 -0.146,-0.01 -0.21,-0.02l0,0.02'
            + 'c-5.387,-0.01 -9.254,0.32 -13.278,1.3'
            + 'c1.443,2.68 1.883,6.18 0.802,10.3'
            + 'l12.808,5.14l12.808,-5.14c-1.081,-4.12 -0.641,-7.62 0.801,-10.3'
            + 'c-4.103,-1 -8.044,-1.32 -13.6,-1.3Z'
    }
};

function shieldKind(cost) {
    if (cost.startsWith('+')) return 'plus';
    if (NEGATIVE_PREFIX.test(cost)) return 'minus';
    return 'zero';
}

function formatLabel(cost) {
    return cost.replace(/^-/, '−').toUpperCase();
}

function labelFontSize(label) {
    if (label.length >= 4) return 8;
    if (label.length === 3) return 9.5;
    return 11.5;
}

export function loyaltyShieldSvg(cost) {
    const label = formatLabel(cost);
    const shape = SHIELD_SHAPES[shieldKind(cost)];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 21" '
        + `fill="currentColor" style="${SHIELD_STYLE}">`
        + `<path fill-rule="evenodd" d="${shape.path}"/>`
        + `<text x="17" y="${shape.y}" text-anchor="middle" dominant-baseline="central" `
        + `font-family="Beleren Bold, sans-serif" font-weight="700" `
        + `font-size="${labelFontSize(label)}">${label}</text></svg>`;
}
