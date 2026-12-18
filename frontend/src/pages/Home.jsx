import { Link } from "react-router-dom";
import { Gift, Truck } from "lucide-react";

import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import MiniDocket from "../components/landing/MiniDocket.jsx";
import RaceDemo from "../components/landing/RaceDemo.jsx";
import Button from "../components/ui/Button.jsx";
import { roleTiles } from "../components/ui/roles.js";

const wrap = "mx-auto max-w-6xl px-5 sm:px-8";

const beats = [
    "Donations pile up at a college NSS desk.",
    "A shelter across the river runs out at 10 PM.",
    "Two volunteers see the same WhatsApp message and drive to the same pile.",
];

const steps = [
    {
        title: "The centre adds stock",
        text: "Every donation is counted in before it shows here.",
        statuses: ["available"],
        note: "20 on the shelf",
    },
    {
        title: "The shelter posts what it needs",
        text: "Item, quantity and deadline. It can be changed at any time.",
        statuses: ["open"],
        note: "20 needed today",
    },
    {
        title: "A volunteer claims the pickup",
        text: "It is theirs for 30 minutes, and nobody else can take it.",
        statuses: ["claimed"],
        note: "Collect within 30 min",
    },
    {
        title: "Delivered and confirmed",
        text: "The shelter counts what arrived and confirms it.",
        statuses: ["collected", "confirmed"],
        note: "20 received",
    },
];

const guarantees = [
    {
        edge: "border-l-pine",
        title: "One pickup, one volunteer.",
        text: "If two people claim at once, only one claim goes through.",
    },
    {
        edge: "border-l-marigold",
        title: "Claims don’t sit forever.",
        text: "If a pickup isn’t collected in 30 minutes, it goes back to stock.",
    },
    {
        edge: "border-l-brick",
        title: "Changed needs are caught on the road.",
        text: "If a shelter needs fewer items, the volunteer is told before delivering and can send the rest to another shelter.",
    },
];

const roleLinks = {
    volunteer: "Join as volunteer",
    shelter: "Register shelter",
    collectionCentre: "Register centre",
    donor: "Become a donor",
};

const Home = () => (
    <>
        <Navbar />

        <main>
            {/* ================= HERO ================= */}

            <section id="home">
                <div
                    className={`${wrap} grid items-start gap-x-12 gap-y-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-20`}
                >
                    <div className="lg:pt-6">
                        <h1 className="text-3xl sm:text-4xl">
                            40 blankets in the car. Which shelter needs them tonight?
                        </h1>
                        <p className="mt-5 max-w-[52ch] text-lg">
                            Blanket Run shows volunteers what each collection centre
                            holds and what each shelter still needs, and makes sure no
                            two people drive to the same pile.
                        </p>
                        <div className="mt-7 flex flex-wrap gap-3">
                            <Button to="/select-role" icon={Gift}>
                                Donate
                            </Button>
                            <Button to="/select-role" variant="secondary" icon={Truck}>
                                Join as volunteer
                            </Button>
                        </div>
                    </div>

                    <RaceDemo />
                </div>
            </section>

            {/* ================= ABOUT ================= */}

            <section id="about">
                <img
                    src="/images/folded-knitwear.webp"
                    alt="Thick grey and brown knitted blankets, folded and stacked"
                    width="1600"
                    height="707"
                    loading="lazy"
                    className="h-56 w-full object-cover object-bottom sm:h-80 lg:h-[26rem]"
                />
                <div className={wrap}>
                    <div className="relative -mt-12 rounded-t-docket bg-frost px-5 pb-16 pt-8 sm:-mx-8 sm:px-8 sm:pt-10 lg:-mt-24">
                        <h2 className="text-2xl sm:text-3xl">
                            What goes wrong on a cold night
                        </h2>
                        <ul className="mt-6 divide-y divide-rule border-y border-rule">
                            {beats.map((beat) => (
                                <li
                                    key={beat}
                                    className="condensed py-4 text-lg font-medium sm:text-xl"
                                >
                                    {beat}
                                </li>
                            ))}
                        </ul>
                        <p className="mt-6 max-w-[62ch] text-lg">
                            With Blanket Run, everyone sees the same stock and the
                            same needs, and a pickup belongs to one person from the
                            moment they claim it.
                        </p>
                    </div>
                </div>
            </section>

            {/* ================= HOW IT WORKS ================= */}

            <section id="how-it-works" className="border-y border-rule bg-paper py-16 lg:py-20">
                <div className={wrap}>
                    <h2 className="text-2xl sm:text-3xl">How a pickup moves</h2>
                    <ol className="mt-8 lg:grid lg:grid-cols-4 lg:gap-6">
                        {steps.map((step, index) => (
                            <li
                                key={step.title}
                                className="relative pb-9 pl-12 last:pb-0 lg:pb-0 lg:pl-0 lg:pt-14"
                            >
                                {/* The rule that joins one step to the next */}
                                {index < steps.length - 1 && (
                                    <span
                                        aria-hidden="true"
                                        className="absolute bottom-0 left-4 top-0 w-px bg-rule lg:-right-6 lg:bottom-auto lg:left-0 lg:top-4 lg:h-px lg:w-auto"
                                    />
                                )}
                                <span
                                    aria-hidden="true"
                                    className="numeral absolute left-0 top-0 flex size-8 items-center justify-center rounded-full border border-pine bg-paper text-lg text-pine"
                                >
                                    {index + 1}
                                </span>
                                <h3 className="text-lg">{step.title}</h3>
                                <p className="mb-4 mt-1 max-w-[48ch] text-slate">
                                    {step.text}
                                </p>
                                <div className="max-w-sm">
                                    <MiniDocket
                                        statuses={step.statuses}
                                        note={step.note}
                                    />
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* ================= WHY THE STOCK STAYS RIGHT ================= */}

            <section className="py-16 lg:py-20">
                <div className={wrap}>
                    <h2 className="text-2xl sm:text-3xl">Why the stock stays right</h2>
                    <ul className="mt-8 grid gap-8 lg:grid-cols-3">
                        {guarantees.map((item) => (
                            <li key={item.title} className={`border-l-4 pl-5 ${item.edge}`}>
                                <h3 className="text-lg">{item.title}</h3>
                                <p className="mt-1 max-w-[52ch]">{item.text}</p>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ================= ROLES ================= */}

            <section id="roles" className="border-t border-rule py-16 lg:py-20">
                <div className={wrap}>
                    <h2 className="text-2xl sm:text-3xl">Get involved</h2>
                    <p className="mt-2 max-w-[60ch] text-slate">
                        One account, one role. Pick the one that matches what you can
                        do this week.
                    </p>
                    <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {roleTiles.map(({ id, title, icon: Icon, line }) => (
                            <li
                                key={id}
                                className="flex flex-col rounded-panel border border-rule bg-paper p-5"
                            >
                                <Icon size={28} strokeWidth={1.75} aria-hidden="true" className="text-pine" />
                                <h3 className="mt-4 text-xl">{title}</h3>
                                <p className="mb-3 mt-1 grow text-slate">{line}</p>
                                <Link
                                    to="/select-role"
                                    className="inline-flex min-h-11 items-center self-start font-semibold text-pine underline underline-offset-4"
                                >
                                    {roleLinks[id]}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            {/* ================= CLOSING ================= */}

            <section className="border-t border-rule bg-paper py-14">
                <div
                    className={`${wrap} flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between`}
                >
                    <h2 className="text-2xl sm:text-3xl">
                        Tonight’s pickups are waiting.
                    </h2>
                    <Button to="/select-role">Get started</Button>
                </div>
            </section>
        </main>

        <Footer />
    </>
);

export default Home;
