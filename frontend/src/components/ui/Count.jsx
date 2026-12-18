import { useLayoutEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";

// A number that ticks to its new value when the data changes.
export default function Count({ value }) {
    const reduceMotion = useReducedMotion();
    const node = useRef(null);
    const shown = useRef(value);

    useLayoutEffect(() => {
        const from = shown.current;
        shown.current = value;

        if (reduceMotion || from === value || !Number.isFinite(value)) {
            return undefined;
        }

        const ticking = animate(from, value, {
            duration: 0.3,
            ease: "easeOut",
            onUpdate: (latest) => {
                if (node.current) {
                    node.current.textContent = String(Math.round(latest));
                }
            },
        });

        return () => ticking.stop();
    }, [value, reduceMotion]);

    return <span ref={node}>{value}</span>;
}
