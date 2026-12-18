import { motion, useReducedMotion } from "framer-motion";

// Opens to its content's height when it appears.
export default function Expand({ children }) {
    const reduceMotion = useReducedMotion();

    return (
        <motion.div
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-clip [overflow-clip-margin:6px]"
        >
            {children}
        </motion.div>
    );
}
