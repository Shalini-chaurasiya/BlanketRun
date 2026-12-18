import { useEffect, useRef } from "react";

const ON_NIGHT = "#ffffff";
const ON_DAY = "#9fb4c8";

// A flake starts above the screen or just outside one side, and blows inwards
function place(flake, width, height, anywhere) {
    const fromLeft = Math.random() < 0.5;
    const fromSide = Math.random() < 0.55;
    const reach = Math.random() ** 1.8 * 0.5 * width;

    flake.size = 1 + Math.random() * 2.6;
    flake.fall = 22 + flake.size * 16;
    flake.blow = (fromLeft ? 1 : -1) * (6 + Math.random() * 20);
    flake.sway = Math.random() * Math.PI * 2;
    flake.x = fromLeft ? reach : width - reach;
    flake.y = anywhere ? Math.random() * height : -10;

    if (fromSide && !anywhere) {
        flake.x = fromLeft ? -10 : width + 10;
        flake.y = Math.random() * height * 0.8;
        flake.blow *= 2.2;
    }
    return flake;
}

// Snow over the whole window: white on parts marked data-night, blue elsewhere.
// It is decoration, so it never takes clicks, and it is thinner and fainter in
// the middle, where the text is.
export default function Snow({ className = "z-40" }) {
    const canvas = useRef(null);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            return undefined;
        }

        const element = canvas.current;
        const context = element.getContext("2d");
        let width = 0;
        let height = 0;
        let flakes = [];
        let last = performance.now();
        let request = 0;

        function resize() {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            const sameWidth = width === window.innerWidth;
            width = window.innerWidth;
            height = window.innerHeight;
            element.width = width * ratio;
            element.height = height * ratio;
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            // Phones resize when the address bar hides. Keep the flakes then.
            if (!sameWidth || !flakes.length) {
                const count = Math.round(Math.min(210, 45 + width / 11));
                flakes = Array.from({ length: count }, () =>
                    place({}, width, height, true),
                );
            }
        }

        function draw(now) {
            const seconds = Math.min((now - last) / 1000, 0.05);
            last = now;
            context.clearRect(0, 0, width, height);

            const nights = [...document.querySelectorAll("[data-night]")].map(
                (section) => section.getBoundingClientRect(),
            );

            for (const flake of flakes) {
                flake.sway += seconds;
                flake.y += flake.fall * seconds;
                flake.x += (flake.blow + Math.sin(flake.sway) * 12) * seconds;
                if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) {
                    place(flake, width, height, false);
                }

                const toMiddle = 1 - Math.abs(flake.x / width - 0.5) * 2;
                const dark = nights.some(
                    (box) => flake.y >= box.top && flake.y < box.bottom,
                );
                context.globalAlpha = 0.9 - 0.65 * Math.max(0, toMiddle);
                context.fillStyle = dark ? ON_NIGHT : ON_DAY;
                context.beginPath();
                context.arc(flake.x, flake.y, flake.size, 0, Math.PI * 2);
                context.fill();
            }
            request = requestAnimationFrame(draw);
        }

        resize();
        window.addEventListener("resize", resize);
        request = requestAnimationFrame(draw);

        return () => {
            cancelAnimationFrame(request);
            window.removeEventListener("resize", resize);
        };
    }, []);

    return (
        <canvas
            ref={canvas}
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 size-full motion-reduce:hidden ${className}`}
        />
    );
}
