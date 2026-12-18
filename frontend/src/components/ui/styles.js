// Class names shared by more than one component.
export const control =
    "mt-1.5 block w-full min-h-11 rounded-control border border-control bg-paper " +
    "px-3 py-2.5 text-base font-normal text-ink placeholder:text-slate " +
    "disabled:border-rule disabled:bg-fog disabled:text-slate";

// The dark surface. `on-night` keeps the focus outline visible.
export const onNight = "on-night bg-night text-paper";

// StatTiles in one strip, with hairlines between them. Add the columns.
export const tileStrip =
    "grid gap-px overflow-hidden rounded-panel border border-rule bg-rule ";

const stubs = {
    blanket: "bg-stub-blanket",
    jacket: "bg-stub-jacket",
    sweater: "bg-stub-sweater",
};

// Every item type has one colour, on dockets and in lists.
export const stubColour = (itemType) => stubs[itemType] || "bg-stub-other";
