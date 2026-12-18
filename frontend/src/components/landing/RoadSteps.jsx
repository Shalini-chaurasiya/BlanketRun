import { useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

// The car seen from above, with blankets on the roof. It points right.
function CarFromAbove() {
    return (
        <svg viewBox="0 0 64 30" width="64" height="30" aria-hidden="true">
            <rect width="64" height="30" rx="9" fill="#ffc24a" />
            <path d="M44 4q6 11 0 22h-5V4zM12 5h5v20h-5q-3-10 0-20z" fill="#1b2f47" />
            <rect x="18" y="5" width="7" height="20" rx="2" fill="#8f2a3b" />
            <rect x="25" y="5" width="7" height="20" rx="2" fill="#f1e3c6" />
            <rect x="32" y="5" width="6" height="20" rx="2" fill="#2f7a55" />
            <path d="M60 4h4v6h-4zM60 20h4v6h-4z" fill="#fff6d8" />
        </svg>
    );
}

// The road runs across on wide screens and down the left side on phones.
// The car follows the scroll, and each stop lights up when the car reaches it.
export default function RoadSteps({ steps }) {
    const root = useRef(null);

    useGSAP(
        () => {
            const list = root.current;
            const car = list.querySelector(".js-road-car");
            const stops = gsap.utils.toArray(".js-stop", list);
            const numbers = gsap.utils.toArray(".js-stop-number", list);
            const mm = gsap.matchMedia();

            const light = (position, isReached) =>
                numbers.forEach((number, i) => {
                    number.dataset.lit = isReached(stops[i], position);
                });

            mm.add("(prefers-reduced-motion: reduce)", () => {
                light(0, () => true);
            });

            mm.add("(min-width: 64rem) and (prefers-reduced-motion: no-preference)", () => {
                gsap.fromTo(
                    car,
                    { x: -90, y: 0, rotation: 0 },
                    {
                        x: () => stops.at(-1).offsetLeft + 40,
                        ease: "none",
                        scrollTrigger: {
                            trigger: list,
                            start: "top 85%",
                            end: "top 25%",
                            scrub: 0.6,
                            invalidateOnRefresh: true,
                        },
                        onUpdate: () =>
                            light(gsap.getProperty(car, "x") + 64, (stop, x) => x >= stop.offsetLeft),
                    },
                );
            });

            mm.add("(max-width: 63.99rem) and (prefers-reduced-motion: no-preference)", () => {
                gsap.fromTo(
                    car,
                    { x: -12, y: -30, rotation: 90 },
                    {
                        y: () => stops.at(-1).offsetTop + 60,
                        ease: "none",
                        scrollTrigger: {
                            trigger: list,
                            start: "top 70%",
                            end: "bottom 75%",
                            scrub: 0.4,
                            invalidateOnRefresh: true,
                        },
                        onUpdate: () =>
                            light(gsap.getProperty(car, "y") + 40, (stop, y) => y >= stop.offsetTop),
                    },
                );
            });
        },
        { scope: root },
    );

    return (
        <ol
            ref={root}
            className="relative mt-10 grid gap-10 pl-16 lg:mt-14 lg:grid-cols-4 lg:gap-8 lg:pl-0 lg:pt-20"
        >
            <li role="presentation" className="contents">
                <span aria-hidden="true" className="road" />
                <span
                    aria-hidden="true"
                    className="js-road-car absolute left-0 top-0 block h-[30px] w-16 motion-reduce:hidden lg:top-[7px]"
                >
                    <CarFromAbove />
                </span>
            </li>
            {steps.map((step, index) => (
                <li key={step.title} className="js-stop">
                    <span
                        aria-hidden="true"
                        className="js-stop-number road-stop numeral flex size-10 items-center justify-center rounded-full text-xl"
                    >
                        {index + 1}
                    </span>
                    <h3 className="mt-4 text-xl">{step.title}</h3>
                    <p className="mt-1.5 max-w-[42ch]">{step.text}</p>
                </li>
            ))}
        </ol>
    );
}
