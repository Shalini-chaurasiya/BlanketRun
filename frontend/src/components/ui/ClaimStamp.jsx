import { motion, useReducedMotion } from "framer-motion";

// The mark a won claim leaves on the docket. `fresh` plays the stamp once.
export default function ClaimStamp({
    fresh = false,
    onStamped,
    children = "Claimed by you",
}) {
    const reduceMotion = useReducedMotion();
    const play = fresh && !reduceMotion;

    return (
        <motion.span
            initial={play ? { scale: 1.15, opacity: 0, rotate: 0 } : false}
            animate={{ scale: 1, opacity: 1, rotate: -4 }}
            transition={{ duration: play ? 0.22 : 0, ease: "easeOut" }}
            onAnimationComplete={onStamped}
            className="condensed inline-block whitespace-nowrap rounded-control border-2 border-night bg-paper px-2 py-0.5 text-sm font-bold text-night"
        >
            {children}
        </motion.span>
    );
}
