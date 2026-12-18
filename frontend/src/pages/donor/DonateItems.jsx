import { Landmark, Truck } from "lucide-react";
import { panel, action } from "../../components/dashboard/dashboardStyles.js";

export default function DonateItems({ choose, go }) {
    return (
        <div className="grid gap-5 md:grid-cols-2">
            {[
                [Landmark, "Drop-off", "Drop off at a centre", "Pick a centre and a time to bring your items."],
                [Truck, "Home pickup", "Request home pickup", "Choose a collection window at your address."]
            ].map(([Icon, mode, title, text]) => (
                <article key={mode} className={panel + " text-center flex flex-col gap-4"}>
                    <div className="rounded-xl bg-[#eef6df] py-9">
                        <Icon className="mx-auto" size={88} strokeWidth={1.4} />
                    </div>
                    <h2 className="text-2xl font-bold">{title}</h2>
                    <p className="text-stone-600 grow">{text}</p>
                    <button className={action} onClick={() =>
                        mode === "Drop-off" ? go("Collection Centres") : choose(mode)}>
                        {title} →
                    </button>
                </article>
            ))}
        </div>
    );
}
