import { URGENCIES } from "./needs.js";

const SELECTED = {
    high: "border-red-400 bg-red-50 text-red-700",
    medium: "border-amber-400 bg-amber-50 text-amber-800",
    low: "border-gray-400 bg-gray-50 text-gray-700"
};

// Three toggle buttons: High · Medium · Low
const UrgencyPicker = ({ value, onChange }) => (
    <fieldset>
        <legend className="block text-sm font-semibold mb-2">
            Urgency
        </legend>

        <div className="grid grid-cols-3 gap-2">
            {URGENCIES.map(({ key, label, hint }) => {
                const selected = value === key;

                return (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onChange(key)}
                        className={`rounded-xl border-2 px-2 py-2.5 text-center transition ${
                            selected
                                ? SELECTED[key]
                                : "border-gray-200 text-gray-600 hover:border-gray-300"
                        }`}
                    >
                        <span className="block font-semibold">{label}</span>
                        <span className="block text-[11px] leading-tight mt-0.5 opacity-80">{hint}</span>
                    </button>
                );
            })}
        </div>
    </fieldset>
);

export default UrgencyPicker;
