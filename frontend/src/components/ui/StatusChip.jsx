import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { statusFor } from "./status.js";

const tones = {
    available: ["border-transparent bg-marigold-tint", "text-marigold-ink"],
    claimed: ["border-transparent bg-night-tint", "text-night"],
    transit: ["border-transparent bg-wool-tint", "text-wool"],
    done: ["border-transparent bg-moss-tint", "text-moss"],
    closed: ["border-transparent bg-slate-tint", "text-slate"],
    returning: ["border-marigold bg-paper", "text-marigold-ink"],
    urgent: ["border-transparent bg-brick-tint", "text-brick"],
};

// One chip for every status in the app. Colour is never the only signal.
export default function StatusChip({ status, label, className = "" }) {
    const reduceMotion = useReducedMotion();
    const { tone, icon: Icon, label: defaultLabel } = statusFor(status);
    const text = label || defaultLabel;
    const [surface, iconTone] = tones[tone];

    return (
        <AnimatePresence mode="wait" initial={false}>
            <motion.span
                key={status + text}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.075 }}
                className={`inline-flex items-center gap-1.5 rounded-control border px-2 py-1 text-left text-xs font-semibold text-ink ${surface} ${className}`}
            >
                <Icon
                    size={15}
                    strokeWidth={2.25}
                    aria-hidden="true"
                    className={`shrink-0 ${iconTone}`}
                />
                {text}
            </motion.span>
        </AnimatePresence>
    );
}
