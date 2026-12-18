import { Link } from "react-router-dom";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import NightHero from "../components/landing/NightHero.jsx";
import RoadSteps from "../components/landing/RoadSteps.jsx";
import Snow from "../components/scene/Snow.jsx";
import SnowToggle from "../components/scene/SnowToggle.jsx";
import useSnow from "../components/scene/useSnow.js";
import Button from "../components/ui/Button.jsx";
import { roleTiles } from "../components/ui/roles.js";

const wrap = "mx-auto max-w-7xl px-5 sm:px-8";
const heading = "wide max-w-[18em] text-2xl sm:text-3xl lg:text-4xl";

const beats = [
    "Donations pile up at a college NSS desk.",
    "A shelter across the river runs out at 10 PM.",
    "Two volunteers see the same WhatsApp message and drive to the same pile.",
];

const steps = [
    {
        title: "The centre counts it in",
        text: "Every donation is counted before it shows in the app.",
    },
    {
        title: "The shelter asks",
        text: "Item, quantity and deadline. It can be changed at any time.",
    },
    {
        title: "One volunteer claims it",
        text: "It is theirs for 30 minutes, and nobody else can take it.",
    },
    {
        title: "The shelter confirms",
        text: "They count what arrived, and the stock stays right.",
    },
];

const guarantees = [
    {
        title: "One pickup, one volunteer",
        text: "If two people claim at once, only one claim goes through. The other person is told before they drive.",
    },
    {
        title: "Claims don’t sit forever",
        text: "If a pickup isn’t collected in 30 minutes, it goes back to stock for someone else.",
    },
    {
        title: "Changed needs are caught on the road",
        text: "If a shelter needs fewer items, the volunteer is told before delivering and can send the rest to another shelter.",
    },
];

const roleLinks = {
    volunteer: "Join as volunteer",
    shelter: "Register shelter",
    collectionCentre: "Register centre",
    donor: "Become a donor",
};

const Home = () => {
    const [snowing, toggleSnow] = useSnow();

    return (
        <>
            <Navbar />
            {snowing && <Snow />}

            <main className="overflow-x-clip">
                <NightHero />

                {/* ================= ABOUT ================= */}

                <section
                    id="about"
                    data-night
                    className="on-night bg-night-ground py-16 text-paper lg:py-24"
                >
                    <div className={`${wrap} grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.5fr]`}>
                        <div>
                            <h2 className={heading}>What goes wrong on a cold night</h2>
                            <SnowToggle
                                snowing={snowing}
                                onToggle={toggleSnow}
                                className="mt-4"
                            />
                        </div>
                        <div>
                            <ul className="divide-y divide-night-line">
                                {beats.map((beat) => (
                                    <li
                                        key={beat}
                                        className="py-5 text-xl font-semibold first:pt-0 sm:text-2xl"
                                    >
                                        {beat}
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-4 max-w-[62ch] text-lg text-mist">
                                With Blanket Run, everyone sees the same stock and
                                the same needs, and a pickup belongs to one person
                                from the moment they claim it.
                            </p>
                        </div>
                    </div>
                </section>

                {/* ================= HOW IT WORKS ================= */}

                <section id="how-it-works" className="bg-fog py-16 lg:py-24">
                    <div className={wrap}>
                        <h2 className={heading}>
                            Four stops between a donation and a warm night
                        </h2>
                        <RoadSteps steps={steps} />
                    </div>
                </section>

                {/* ================= WHY THE STOCK STAYS RIGHT ================= */}

                <section className="bg-paper py-16 lg:py-24">
                    <div className={`${wrap} grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.5fr]`}>
                        <h2 className={heading}>Why the stock stays right</h2>
                        <dl className="divide-y divide-rule">
                            {guarantees.map((item) => (
                                <div key={item.title} className="py-6 first:pt-0">
                                    <dt className="text-xl font-bold">{item.title}</dt>
                                    <dd className="mt-1.5 max-w-[58ch] text-lg text-slate">
                                        {item.text}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </div>
                </section>

                {/* ================= ROLES ================= */}

                <section id="roles" className="bg-fog py-16 lg:py-24">
                    <div className={wrap}>
                        <h2 className={heading}>Get involved</h2>
                        <p className="mt-3 max-w-[60ch] text-lg text-slate">
                            One account, one role. Pick the one that matches what you
                            can do this week.
                        </p>
                        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                            {roleTiles.map(({ id, title, icon: Icon, line }) => (
                                <li
                                    key={id}
                                    className={`flex flex-col rounded-panel p-6 ${
                                        id === "volunteer"
                                            ? "bg-marigold lg:col-span-2"
                                            : "bg-paper"
                                    }`}
                                >
                                    <Icon size={32} strokeWidth={1.75} aria-hidden="true" />
                                    <h3
                                        className={`mt-5 ${
                                            id === "volunteer" ? "text-2xl" : "text-xl"
                                        }`}
                                    >
                                        {title}
                                    </h3>
                                    <p className="mb-4 mt-1.5 max-w-[34ch] grow">{line}</p>
                                    <Link
                                        to="/select-role"
                                        className="inline-flex min-h-11 items-center self-start font-semibold underline underline-offset-4"
                                    >
                                        {roleLinks[id]}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ================= CLOSING ================= */}

                <section
                    data-night
                    className="on-night bg-night-ground py-16 text-paper lg:py-20"
                >
                    <div
                        className={`${wrap} flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between`}
                    >
                        <h2 className={heading}>Tonight’s pickups are waiting.</h2>
                        <Button to="/select-role" variant="claim">
                            Get started
                        </Button>
                    </div>
                </section>
            </main>

            <Footer />
        </>
    );
};

export default Home;
