function isEmpty(value) {
    if (Array.isArray(value)) return value.length === 0;
    return value === undefined || value === null || value === '';
}

export default function compactObject(object, requiredKeys = []) {
    const result = {};
    for (const [key, value] of Object.entries(object)) {
        if (isEmpty(value) && !requiredKeys.includes(key)) continue;
        result[key] = value ?? '';
    }
    return result;
}
