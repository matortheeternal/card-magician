const ENTERS_ATTACKING = /\battacking\b/i;

export function isSelfEntry(node) {
    return Boolean(node.subject?.refersToSelf) && !ENTERS_ATTACKING.test(node.raw ?? '');
}
