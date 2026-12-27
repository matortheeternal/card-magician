export default function levelKeys(range, text, statsSuffix) {
    return {
        range,
        text,
        power: `power${statsSuffix}`,
        toughness: `toughness${statsSuffix}`
    };
}
