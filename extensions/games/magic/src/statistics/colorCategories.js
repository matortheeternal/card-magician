export function colorCategory({ key, name, chartColor, icon }) {
    return { id: key, label: name, color: chartColor, icon };
}

export function colorCategories(colors) {
    return [...colors.all, colors.multicolor, colors.colorless].map(colorCategory);
}
