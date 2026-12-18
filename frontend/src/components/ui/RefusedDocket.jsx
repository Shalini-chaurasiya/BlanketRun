import Button from "./Button.jsx";
import Docket from "./Docket.jsx";
import DocketHead from "./DocketHead.jsx";
import RefusedNote from "./RefusedNote.jsx";

// A copy of the pickup whose claim was refused. The list reloads right after,
// so without this copy the docket would vanish with no explanation.
export default function RefusedDocket({ row, message, onDismiss }) {
    return (
        <Docket
            quantity={row.quantity}
            itemType={row.itemType}
            itemName={row.itemName}
            priority={row.priority}
            refused
            shakeOnMount
            dimmed
            strip={
                <div className="space-y-1 border-t border-rule p-4">
                    <RefusedNote>{message}</RefusedNote>
                    <Button type="button" variant="quiet" onClick={onDismiss}>
                        Dismiss
                    </Button>
                </div>
            }
        >
            <DocketHead
                title={row.shelter || "Shelter"}
                from={row.centre}
                status="cancelled"
                statusLabel="Not claimed"
                priority={row.priority}
                requiredBy={row.requiredBy}
            />
        </Docket>
    );
}
