import {
    CheckCircle,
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
                completed: true
            },

            {
                title: "Collection Pending",
                completed: false
            }
        ]

        : [

            {
                title: "Items Collected",
                completed: true
            },

            {
                title: "In Transit",
                completed: true
            },

            {
                title: "Delivery Pending",
                completed: false
            }
        ];


    return (

        <section className="bg-[#faf8f1] rounded-2xl p-5">

            <div className="flex items-center gap-2 mb-5">

                <Truck size={22} />

                <h3 className="font-bold text-lg text-primary">
                    Journey Progress
                </h3>

            </div>


            <div className="space-y-4">

                {steps.map((step) => (

                    <div
                        key={step.title}
                        className="flex items-center gap-3"
                    >

                        {step.completed ? (

                            <CheckCircle
                                size={23}
                                className="text-emerald-600"
                            />

                        ) : (

                            <Clock
                                size={23}
                                className="text-amber-500"
                            />

                        )}


                        <span className="font-medium">

                            {step.title}

                        </span>

                    </div>

                ))}

            </div>

        </section>
    );
};

export default TrackingTimeline;