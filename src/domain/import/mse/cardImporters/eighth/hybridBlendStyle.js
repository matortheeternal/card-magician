export default function hybridBlendStyle(stylingData, key = 'grey_hybrid_name') {
    return stylingData?.[key] === 'no' ? 'hybrid' : 'grey';
}
