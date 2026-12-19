import {
    CheckCircle2,
    Clock,
    Truck
} from "lucide-react";


const TrackingTimeline = ({ row }) => {

    const homePickup =
        row.status === "Claimed";


    const steps = homePickup

        ? [

            {
                title: "Volunteer Assigned",
                detail: "Claimed and preparing for pickup",
                completed: true
            },

            {
                title: "Collection Pending",
                detail: "Awaiting handover from donor",
                completed: false
            }
        ]

        : [

            {
                title: "Items Collected",
                detail: "Picked up from collection centre",
                completed: true
            },

            {
                title: "In Transit",
                detail: "En route to destination",
                completed: true
            },

            {
                title: "Delivery Pending",
                detail: "Awaiting shelter confirmation",
                completed: false
            }
        ];


    return (

        <section className="rounded-2xl bg-cream p-5">

            <div className="mb-5 flex items-center gap-2.5 text-primary">

                <span className="rounded-lg bg-sage p-2">
                    <Truck size={20} />
                </span>

                <h3 className="text-lg font-bold">
                    Journey Progress
                </h3>

            </div>


            <ol className="relative space-y-0">

                {steps.map((step, index) => {
                    const isLast = index === steps.length - 1;
                    return (
                        <li
                            key={step.title}
                            className="relative flex gap-3.5 pb-6 last:pb-0"
                        >
                            {!isLast && (
                                <span
                                    aria-hidden="true"
                                    className={
                                        "absolute left-[11px] top-6 bottom-0 w-0.5 " +
                                        (step.completed ? "bg-emerald-400" : "bg-stone-300")
                                    }
                                />
                            )}

                            <span className="relative z-10 shrink-0 rounded-full bg-cream">
                                {step.completed ? (
                                    <CheckCircle2
                                        size={24}
                                        className="text-secondary"
                                    />
                                ) : (
                                    <Clock
                                        size={24}
                                        className="text-amber-500"
                                    />
                                )}
                            </span>

                            <div>
                                <p className={
                                    "font-semibold leading-6 " +
                                    (step.completed ? "text-primary" : "text-stone-700")
                                }>
                                    {step.title}
                                </p>
                                <p className="text-xs text-stone-500">
                                    {step.detail}
                                </p>
                            </div>
                        </li>
                    );
                })}

            </ol>

        </section>
    );
};

export default TrackingTimeline;