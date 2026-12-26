const COLOR_TRAITS = ['isHybrid', 'isMulticolor', 'isColorless', 'isLand', 'isArtifact'];

function colorSignature(face) {
    const identity = activeGame.ColorIdentity.fromCardFace(face);
    const colors = identity.colors.map(color => color.char).join('');
    const traits = COLOR_TRAITS.filter(trait => identity[trait]());
    return [colors, ...traits].join(' ');
}

export default function dropInheritedColor(top, bottom) {
    if (!bottom.colorOverride) return;
    if (colorSignature(top) === colorSignature(bottom)) delete bottom.colorOverride;
}
