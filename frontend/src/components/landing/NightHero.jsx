import { useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Truck } from "lucide-react";

import Button from "../ui/Button.jsx";
import NightScene from "../scene/NightScene.jsx";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SCENE_WIDTH = 1600;
const SCENE_HEIGHT = 560;
const CAR_AT_CENTRE = 375;
const CAR_AT_SHELTER = 1130;
const LIT = "#ffcf6b";

// What the page says at each point of the example. It never calls the API.
const PHASES = {
    ready: {
        button: "Claim this pickup",
        pile: "20 blankets ready",
        need: "needs 20 tonight",
        status: "An example. Press it and see what happens when two people want the same pile.",
    },
    claimed: {
        button: "Claimed. It’s yours.",
        pile: "claimed by you",
        need: "needs 20 tonight",
        status: "You got it. Aman tapped 0.3 seconds later and was told at once.",
    },
    driving: {
        button: "On the way",
        pile: "collected",
        need: "20 on the way",
        status: "Crossing the Yamuna. The shelter can see that 20 blankets are coming.",
    },
    arrived: {
        button: "Run it again",
        pile: "collected",
        need: "20 received",
        status: "Delivered. One pile, one driver, and nobody drove for nothing.",
    },
};

export default function NightHero() {
    const root = useRef(null);
    const scene = useRef(null);
    const run = useRef(null);
    const intro = useRef(null);
    const [phase, setPhase] = useState("ready");
    const copy = PHASES[phase];
    const busy = phase === "claimed" || phase === "driving";

    useGSAP(
        () => {
            const svg = scene.current;
            const camera = { progress: 0 };

            // On narrow screens the scene does not fit, so the view follows the car
            const frame = () => {
                const { width, height } = svg.getBoundingClientRect();
                if (!width || !height) return;
                const visible = Math.min(SCENE_WIDTH, (SCENE_HEIGHT * width) / height);
                const left = camera.progress * (SCENE_WIDTH - visible);
                svg.setAttribute("viewBox", `${left} 0 ${visible} ${SCENE_HEIGHT}`);
            };
            const observer = new ResizeObserver(frame);
            observer.observe(svg);

            gsap.set(".js-wheel", { transformOrigin: "50% 50%" });
            gsap.set(".js-body", { transformOrigin: "50% 100%" });
            gsap.set(".js-car", { x: CAR_AT_CENTRE });
            gsap.set(".js-rival", { x: -160 });

            // ----- The claim, from loading to lights on -----

            const drive = { duration: 4.2, ease: "power2.inOut" };
            const tl = gsap.timeline({ paused: true });

            const pile = gsap.utils.toArray(".js-pile");
            const roof = gsap.utils.toArray(".js-roof");
            const drops = gsap.utils.toArray(".js-drop");

            // The top blanket hops first and lands at the bottom of the roof stack
            roof.forEach((onRoof, i) => {
                const blanket = pile[2 - i];
                const start = 0.1 + i * 0.22;
                const landed = start + 0.65;
                const rise = Number(onRoof.getAttribute("y")) - Number(blanket.getAttribute("y"));

                tl.to(blanket, { x: 251, scaleX: 0.77, duration: 0.65, ease: "none" }, start)
                    .to(blanket, { y: rise - 60, duration: 0.38, ease: "power2.out" }, start)
                    .to(blanket, { y: rise, duration: 0.27, ease: "power2.in" }, start + 0.38)
                    .set(blanket, { opacity: 0 }, landed)
                    .set(onRoof, { opacity: 1 }, landed)
                    .to(".js-body", { scaleY: 0.96, duration: 0.07, yoyo: true, repeat: 1 }, landed);
            });

            tl.to(".js-rival", { x: 228, duration: 1.1, ease: "power3.out" }, 0.35)
                .to(".js-refused", { opacity: 1, duration: 0.25 }, 1.3)
                .call(setPhase, ["driving"], 2.3)
                .addLabel("go", 2.3)
                .to(".js-body", { rotation: -2.5, duration: 0.5 }, "go")
                .to(".js-body", { rotation: 0, duration: 0.8 }, "go+=0.7")
                .to(".js-body", { y: -2, duration: 0.14, yoyo: true, repeat: 19 }, "go+=0.6")
                .to(".js-body", { rotation: 2.5, duration: 0.4 }, "go+=3.3")
                .to(".js-body", { rotation: 0, duration: 0.4, ease: "back.out(3)" }, "go+=3.9")
                .to(".js-car", { x: CAR_AT_SHELTER, ...drive }, "go")
                .to(".js-wheel", { rotation: "+=3600", ...drive }, "go")
                .to(camera, { progress: 1, onUpdate: frame, ...drive }, "go")
                .addLabel("stop", "go+=4.3")
                .to(".js-beam", { opacity: 0.25, duration: 0.3 }, "stop")
                .set(roof, { opacity: 0 }, "stop+=0.1")
                .set(drops, { opacity: 1 }, "stop+=0.1")
                .to(drops, { x: 218, duration: 0.7, ease: "none", stagger: 0.18 }, "stop+=0.1")
                .to(drops, { y: -45, duration: 0.3, ease: "power2.out", stagger: 0.18 }, "stop+=0.1")
                .to(drops, { y: 55, duration: 0.4, ease: "power2.in", stagger: 0.18 }, "stop+=0.4")
                .to(drops, { opacity: 0, duration: 0.15, stagger: 0.18 }, "stop+=0.7")
                .to(".js-window", { fill: LIT, duration: 0.25, stagger: { each: 0.22, from: "end" } }, "stop+=0.8")
                .to(".js-glow", { opacity: 1, duration: 1 }, "stop+=0.9")
                .call(setPhase, ["arrived"], "stop+=1.7");

            run.current = tl;

            // ----- Motion that is not needed to follow the story -----

            const mm = gsap.matchMedia();

            mm.add("(prefers-reduced-motion: no-preference)", () => {
                intro.current = gsap
                    .timeline()
                    .from(".js-car", { x: -330, duration: 2, ease: "power2.out" })
                    .from(".js-wheel", { rotation: -1800, duration: 2, ease: "power2.out" }, 0)
                    .fromTo(
                        ".js-body",
                        { rotation: 0 },
                        { rotation: 2, duration: 0.25, yoyo: true, repeat: 1 },
                        1.5,
                    );

                gsap.to(".js-skyline, .js-moon", {
                    y: 50,
                    ease: "none",
                    scrollTrigger: {
                        trigger: root.current,
                        start: "top top",
                        end: "bottom top",
                        scrub: true,
                    },
                });

                return () => {
                    intro.current = null;
                };
            });

            mm.add("(hover: hover) and (prefers-reduced-motion: no-preference)", () => {
                // Far layers move less than near ones, against the pointer
                const layers = [
                    [".js-moon", -10],
                    [".js-skyline", -18],
                    [".js-bridge", -5],
                    [".js-near", -46],
                ].map(([target, depth]) => ({
                    depth,
                    move: gsap.quickTo(target, "x", { duration: 0.9, ease: "power3" }),
                }));
                const hero = root.current;
                const onMove = (event) => {
                    const fromCentre = event.clientX / window.innerWidth - 0.5;
                    layers.forEach(({ depth, move }) => move(fromCentre * 2 * depth));
                };
                hero.addEventListener("pointermove", onMove);
                return () => hero.removeEventListener("pointermove", onMove);
            });

            return () => observer.disconnect();
        },
        { scope: root },
    );

    function claim() {
        if (busy) return;
        intro.current?.progress(1);
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            run.current.progress(1, true);
            setPhase("arrived");
            return;
        }
        setPhase("claimed");
        run.current.restart();
    }

    return (
        <section
            id="home"
            ref={root}
            data-night
            className="night-sky relative min-h-[calc(100svh-4rem)] overflow-clip pb-[22rem] text-paper sm:min-h-[max(40rem,min(60rem,calc(100svh-4rem)))] sm:pb-0"
        >
            <div
                aria-hidden="true"
                className="js-moon night-moon absolute right-[12%] top-[9%] hidden size-20 rounded-full lg:block"
            />

            <NightScene
                ref={scene}
                pileLabel={copy.pile}
                needLabel={copy.need}
                className="h-[22rem] sm:h-[62%]"
            />

            <div className="relative mx-auto max-w-7xl px-5 pt-7 sm:px-8 sm:pt-9">
                <h1 className="wide max-w-[12.5em] text-[clamp(2.1rem,min(4.6vw,8.4svh),4.6rem)] leading-[1.04]">
                    The blankets are here. The cold is across the river.
                </h1>
                <p className="mt-4 max-w-[54ch] text-lg text-mist">
                    Blanket Run shows volunteers which shelter needs blankets
                    tonight, and gives each pickup to one driver only.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Button
                        variant="claim"
                        onClick={claim}
                        aria-disabled={busy}
                        className="min-w-48"
                    >
                        {copy.button}
                    </Button>
                    <Button to="/select-role" variant="night" icon={Truck}>
                        Join as volunteer
                    </Button>
                </div>
                <p aria-live="polite" className="mt-3 min-h-11 max-w-[60ch] text-sm text-mist">
                    {copy.status}
                </p>
            </div>
        </section>
    );
}
