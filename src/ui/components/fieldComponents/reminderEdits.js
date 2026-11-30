function replaceReminder(selection, edit) {
    const { start, end, replacement } = edit;
    if (selection <= start) return selection;
    return Math.max(start, selection + replacement.length - (end - start));
}

export function applyReminderEdits(code, start, end, choices) {
    let value = code;
    const edits = choices
        .filter(choice => choice.current !== choice.text)
        .sort((a, b) => b.start - a.start);
    for (const edit of edits) {
        const replacement = edit.text ? ` (${edit.text})` : '';
        value = value.slice(0, edit.start) + replacement + value.slice(edit.end);
        const range = { ...edit, replacement };
        start = replaceReminder(start, range);
        end = replaceReminder(end, range);
    }
    return { value, selection: { start, end } };
}
