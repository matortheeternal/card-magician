function colorSymbols(identity) {
    const hybrid = Boolean(identity.isHybrid());
    return identity.colors.map(({ char }) => ({ colors: [char], hybrid }));
}

function isMulticolorWithoutColors(identity) {
    return identity.colors.length < 2 && Boolean(identity.isMulticolor());
}

export default function inheritColor(upper, lower) {
    const anyColor = isMulticolorWithoutColors(upper);
    lower.addColorSource('flip', colorSymbols(upper), false, anyColor);
}
