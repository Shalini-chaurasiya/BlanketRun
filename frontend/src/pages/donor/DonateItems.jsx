import RoleArt from "../../components/scene/RoleArt.jsx";
import Button from "../../components/ui/Button.jsx";

export default function DonateItems({ choose, go }) {
    return (
        <div className="grid gap-5 md:grid-cols-2">
            {[
                [
                    "collectionCentre",
                    "Drop-off",
                    "Drop off at a centre",
                    "Pick a centre and a time to bring your items.",
                    "Choose a centre",
                ],
                [
                    "volunteer",
                    "Home pickup",
                    "Have it collected",
                    "Choose a collection time at your address. A volunteer comes to you.",
                    "Request home pickup",
                ],
            ].map(([art, mode, title, text, label]) => (
                <article
                    key={mode}
                    className="flex flex-col items-start gap-3 rounded-panel border border-rule bg-paper p-5 lg:p-7"
                >
                    <RoleArt role={art} className="h-24" />
                    <h2 className="text-2xl">{title}</h2>
                    <p className="grow">{text}</p>
                    <Button
                        type="button"
                        className="mt-2"
                        onClick={() =>
                            mode === "Drop-off" ? go("Collection Centres") : choose(mode)
                        }
                    >
                        {label}
                    </Button>
                </article>
            ))}
        </div>
    );
}
