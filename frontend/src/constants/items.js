// Item types for bundles (centre stock) and needs (shelter requests). Must match backend/config/items.js
export const ITEMS = [
    { key: "blankets", label: "Blankets", singular: "blanket" },
    { key: "jackets", label: "Jackets", singular: "jacket" },
    { key: "sweaters", label: "Sweaters", singular: "sweater" }
];

export const MAX_PER_ITEM = 500;
export const MAX_NOTE = 200;

// { blankets: 20, jackets: 8, sweaters: 0 } -> "20 blankets · 8 jackets"
export const describeItems = (items = {}) =>
    ITEMS
        .filter(({ key }) => (items[key] ?? 0) > 0)
        .map(({ key, singular }) => {
            const count = items[key];
            return `${count} ${count === 1 ? singular : `${singular}s`}`;
        })
        .join(" · ");
