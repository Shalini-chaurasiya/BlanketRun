import { motion, useReducedMotion } from "framer-motion";
import Count from "./Count.jsx";
import ItemIcon from "./ItemIcon.jsx";
import { itemWord } from "./format.js";

const stubs = {
    blanket: "bg-stub-blanket",
    jacket: "bg-stub-jacket",
    sweater: "bg-stub-sweater",
};

const edges = {
    High: "border-l-brick",
    Medium: "border-l-marigold",
    Low: "border-l-rule",
};

const SHAKE = [0, -6, 6, -3, 0];

// A half circle that cuts the paper where the perforation meets the edge.
const notch =
    "pointer-events-none absolute left-[7.45rem] hidden h-2 w-4 border border-rule bg-frost @md:block ";

// The consignment slip: a stub with the quantity, a perforation, the details,
// and an optional strip along the bottom.
// It responds to its own width, so it works in one or two columns.
export default function Docket({
    as: Tag = "article",
    quantity,
    itemType,
    itemName,
    priority,
    stamp,
    strip,
    refused = false,
    shakeOnMount = false,
    dimmed = false,
    children,
    ...rest
}) {
    const reduceMotion = useReducedMotion();

    return (
        <Tag className="@container min-w-0" {...rest}>
            <motion.div
                initial={shakeOnMount ? { x: 0 } : false}
                animate={{ x: refused && !reduceMotion ? SHAKE : 0 }}
                transition={{ duration: 0.3 }}
                className={
                    "relative rounded-docket border border-l-4 border-rule bg-paper transition-shadow hover:shadow-docket " +
                    (edges[priority] || "border-l-rule")
                }
            >
                <div className="overflow-hidden rounded-r-[13px] rounded-l-panel">
                    <div
                        className={
                            "@md:grid @md:grid-cols-[8rem_minmax(0,1fr)] " +
                            (dimmed ? "opacity-60" : "")
                        }
                    >
                        <div
                            className={
                                "flex items-center gap-3 border-b-2 border-dashed border-control/50 px-5 py-4 " +
                                "@md:flex-col @md:items-start @md:gap-1.5 @md:border-b-0 @md:border-r-2 @md:px-4 @md:py-5 " +
                                (stubs[itemType] || "bg-stub-other")
                            }
                        >
                            <span className="numeral text-4xl">
                                <Count value={quantity} />
                            </span>
                            <span className="flex min-w-0 items-center gap-1.5 font-semibold leading-tight [overflow-wrap:anywhere]">
                                <ItemIcon type={itemType} size={20} className="shrink-0" />
                                {itemWord(quantity, itemType, itemName)}
                            </span>
                            {stamp && (
                                <span className="ml-auto shrink-0 @md:-ml-1 @md:mt-auto @md:pt-4">
                                    {stamp}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0 space-y-4 p-5">{children}</div>
                    </div>
                    {strip}
                </div>
                <span
                    aria-hidden="true"
                    className={notch + "-top-px rounded-b-full border-t-0"}
                />
                {!strip && (
                    <span
                        aria-hidden="true"
                        className={notch + "-bottom-px rounded-t-full border-b-0"}
                    />
                )}
            </motion.div>
        </Tag>
    );
}
