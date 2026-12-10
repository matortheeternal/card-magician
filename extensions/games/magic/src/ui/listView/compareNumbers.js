function sortValue(value) {
    return value ?? -Number.MAX_VALUE;
}

export default function compareNumbers(id) {
    return (a, b) => sortValue(a.data[id]) - sortValue(b.data[id]);
}
