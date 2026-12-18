import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button.jsx";
import ClaimStamp from "../ui/ClaimStamp.jsx";
import CountdownStrip from "../ui/CountdownStrip.jsx";
import Docket from "../ui/Docket.jsx";
import DocketHead from "../ui/DocketHead.jsx";
import Field from "../ui/Field.jsx";
import RefusedNote from "../ui/RefusedNote.jsx";
import { control } from "../ui/styles.js";

const RIVAL_DELAY_MS = 300;
const MAX_QUANTITY = 20;

const today = () => new Date().toLocaleDateString("sv-SE");

// An example docket with made-up data. It never calls the API.
// open → won (you were first) or sending → lost (you are Aman, 300 ms late)
export default function RaceDemo() {
    const [stage, setStage] = useState("open");
    const [rivalRefused, setRivalRefused] = useState(false);
    const [claimedAt, setClaimedAt] = useState(null);
    const [quantity, setQuantity] = useState(String(MAX_QUANTITY));
    const timer = useRef(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    function claim(event) {
        event.preventDefault();
        setClaimedAt(Date.now());
        setStage("won");
        timer.current = window.setTimeout(
            () => setRivalRefused(true),
            RIVAL_DELAY_MS,
        );
    }

    function playAsAman() {
        window.clearTimeout(timer.current);
        setRivalRefused(false);
        setQuantity(String(MAX_QUANTITY));
        setStage("sending");
        timer.current = window.setTimeout(() => setStage("lost"), RIVAL_DELAY_MS);
    }

    function startOver() {
        window.clearTimeout(timer.current);
        setRivalRefused(false);
        setQuantity(String(MAX_QUANTITY));
        setStage("open");
    }

    const won = stage === "won";
    const lost = stage === "lost";

    return (
        <div>
            <p className="mb-2 text-sm text-slate">
                Example. Press the button to see what happens when two people want
                the same pickup.
            </p>
            <Docket
                as="div"
                quantity={won ? Number(quantity) : MAX_QUANTITY}
                itemType="blanket"
                priority="High"
                refused={lost}
                dimmed={lost}
                stamp={won && <ClaimStamp fresh />}
                strip={
                    won && (
                        <CountdownStrip
                            startedAt={new Date(claimedAt).toISOString()}
                            expiresAt={new Date(claimedAt + 30 * 60000).toISOString()}
                        />
                    )
                }
            >
                <DocketHead
                    title="Rain Basera, Civil Lines"
                    from="MNNIT NSS Desk"
                    status={won || lost ? "claimed" : "available"}
                    statusLabel={lost ? "Claimed by someone else" : undefined}
                    priority="High"
                    requiredBy={today()}
                />
                {!won && (
                    <form className="flex flex-wrap items-end gap-3" onSubmit={claim}>
                        <Field label="Quantity to collect" className="w-36">
                            <input
                                className={control}
                                type="number"
                                min="1"
                                max={MAX_QUANTITY}
                                value={quantity}
                                onChange={(event) => setQuantity(event.target.value)}
                                disabled={stage !== "open"}
                                required
                            />
                        </Field>
                        <Button
                            variant="claim"
                            loading={stage === "sending"}
                            loadingLabel="Claiming as Aman…"
                            disabled={lost}
                        >
                            Claim pickup
                        </Button>
                    </form>
                )}
            </Docket>

            <div className="mt-3 min-h-28 space-y-1" role="status">
                {won && rivalRefused && (
                    <p>
                        Aman’s claim was refused because this pickup was already
                        taken.
                    </p>
                )}
                {lost && (
                    <RefusedNote>
                        Someone else claimed this pickup first. You are Aman this
                        time, 300 ms too late.
                    </RefusedNote>
                )}
                {won && rivalRefused && (
                    <Button
                        type="button"
                        variant="quiet"
                        className="-ml-2"
                        onClick={playAsAman}
                    >
                        Try again as Aman
                    </Button>
                )}
                {lost && (
                    <Button
                        type="button"
                        variant="quiet"
                        className="-ml-2"
                        onClick={startOver}
                    >
                        Start over
                    </Button>
                )}
            </div>
        </div>
    );
}
