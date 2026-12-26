export const FRONT_CREDIT_FIELDS = [
    'additional_credit', 'additional_credit_brush',
    'additional_credit_2', 'additional_credit_brush_2',
    'additional_credit_3', 'additional_credit_brush_3',
    'vorthos_box'
];

export const BACK_CREDIT_FIELDS = {
    additional_credit_4: ['back', 'additional_credit'],
    additional_credit_brush_4: ['back', 'additional_credit_brush']
};

export function onFace(face, keys) {
    return Object.fromEntries(keys.map(key => [key, [face, key]]));
}

export function skipped(keys) {
    return Object.fromEntries(keys.map(key => [key, null]));
}

export const DOUBLE_FACED_FIELD_LOCATIONS = {
    ...onFace('front', ['additional_credit_2', 'additional_credit_brush_2']),
    ...BACK_CREDIT_FIELDS
};
