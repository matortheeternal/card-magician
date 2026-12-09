const HIDDEN_PREFIXES = new Set(['kind']);
const CAMEL_BOUNDARY = /([a-z])([A-Z])/g;
const formatter = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1, signDisplay: 'always'
});

function featureParts(feature) {
    const separator = feature.indexOf(':');
    return [feature.slice(0, separator), feature.slice(separator + 1)];
}

function featureWords(name) {
    const spaced = name.replace(CAMEL_BOUNDARY, '$1 $2').replaceAll('-', ' ');
    const words = spaced.toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

function isShown({ feature }) {
    return !HIDDEN_PREFIXES.has(featureParts(feature)[0]);
}

export function describeFactor({ feature, contribution }) {
    return `${featureWords(featureParts(feature)[1])} ${formatter.format(contribution)}`;
}

export function describeFactors(factors) {
    return factors.filter(isShown).map(describeFactor);
}
