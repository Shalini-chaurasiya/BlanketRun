import { Landmark } from "lucide-react";
import { centres } from "../../hooks/useDonations.js";
import { panel, action, linkButton } from "../../components/dashboard/dashboardStyles.js";

export default function CollectionCentres({ choose }) {
    return centres.map(c => (
        <article className={panel + " flex flex-wrap gap-5 items-center"} key={c.id}>
            <Landmark className="rounded-xl p-4 bg-[#e6f1da]" size={80} />
            <div className="grow space-y-1">
                <h2 className="text-xl font-bold">{c.name}</h2>
                <a target="_blank" rel="noopener noreferrer" className={linkButton}
                   href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(c.address)}>
                    {c.address}
                </a>
                <p>{c.hours} IST</p>
            </div>
            <button className={action} onClick={() => choose("Drop-off", c.id)}>Select centre →</button>
        </article>
    ));
}
