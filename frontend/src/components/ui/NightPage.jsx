import NightScene from "../scene/NightScene.jsx";
import Snow from "../scene/Snow.jsx";
import SnowToggle from "../scene/SnowToggle.jsx";
import useSnow from "../scene/useSnow.js";
import SimpleBar from "./SimpleBar.jsx";

// A full page in the landing page's night, with the scene and the snow behind
// the content. For pages before the dashboard. `bar` goes in the top bar.
export default function NightPage({ bar, children }) {
    const [snowing, toggleSnow] = useSnow();

    return (
        <div
            data-night
            className="on-night night-sky relative flex min-h-dvh flex-col overflow-clip text-paper"
        >
            <NightScene still className="h-[min(60%,34rem)]" />
            {snowing && <Snow className="z-0" />}
            <div className="relative z-10 flex flex-1 flex-col">
                <SimpleBar className="max-w-6xl">{bar}</SimpleBar>
                {children}
                <div className="mx-auto mt-auto w-full max-w-6xl px-5 pb-3 sm:px-8">
                    <SnowToggle snowing={snowing} onToggle={toggleSnow} />
                </div>
            </div>
        </div>
    );
}
