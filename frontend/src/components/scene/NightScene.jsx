import {
    Car,
    Centre,
    IndiaGate,
    LotusTemple,
    QutubMinar,
    Shelter,
    SignatureBridge,
    UnloadedBlankets,
} from "./parts.jsx";

const description = {
    role: "img",
    "aria-label":
        "Night in Delhi. A yellow car waits at a collection centre. Across the Signature Bridge is a shelter that needs blankets.",
};

// A collection centre on the left bank of the Yamuna, Delhi's Signature Bridge,
// and a shelter on the right bank.
// `still` is the version behind the log in pages: no labels, the car on the
// bridge and the shelter lit. Without it, NightHero animates the scene.
export default function NightScene({
    ref,
    pileLabel,
    needLabel,
    still = false,
    className = "",
}) {
    return (
        <svg
            ref={ref}
            viewBox="0 0 1600 560"
            preserveAspectRatio="xMidYMax slice"
            className={`night-scene absolute inset-x-0 bottom-0 w-full overflow-visible ${className}`}
            {...(still ? { "aria-hidden": true } : description)}
        >
            <defs>
                <radialGradient id="window-glow">
                    <stop offset="0" stopColor="#ffcf6b" stopOpacity=".6" />
                    <stop offset="1" stopColor="#ffcf6b" stopOpacity="0" />
                </radialGradient>
            </defs>

            <g className="js-skyline" fill="#46617f">
                <path
                    opacity=".55"
                    d="M-60 430V340h90v-26h60v40h70v-58h54v34h40v30h70v-24h46v40h90v54zM700 430v-58h60v-24h54v36h70v-50h50v30h80v66zM1230 430v-74h60v-44h60v30h60v-50h70v60h60v-34h60v44h70v68z"
                />
                <IndiaGate />
                <LotusTemple />
                <QutubMinar />
            </g>

            <g className="js-bridge">
                <SignatureBridge />
            </g>

            {/* ================= RIVER, BANKS AND ROAD ================= */}

            <rect y="424" width="1600" height="136" fill="#35526f" />
            <path d="M896 428h34v132h-34z" fill="#8fa6ba" opacity=".4" />
            <path
                d="M700 470h70M800 512h110M960 488h60M1010 538h120M1130 466h60M740 544h60"
                stroke="#8fa6ba"
                strokeWidth="3"
                strokeLinecap="round"
                opacity=".5"
            />
            <path d="M0 420h646l44 140H0zM1276 420h324v140h-368z" fill="#14243a" />
            <rect y="408" width="1600" height="20" fill="#0c1726" />
            <path d="M0 418h1600" stroke="#f4d27a" strokeWidth="2" strokeDasharray="26 26" />

            {/* The log in card stands here on the still version */}
            {!still && <Centre />}

            <ellipse
                className="js-glow"
                cx="1404"
                cy="350"
                rx="200"
                ry="130"
                fill="url(#window-glow)"
                opacity={still ? 1 : 0}
            />
            <Shelter lit={still} />

            {still ? (
                <g transform="translate(960)">
                    <Car loaded />
                </g>
            ) : (
                <>
                    <text x="120" y="456" className="scene-label">
                        Timarpur collection centre
                    </text>
                    <text x="120" y="480" className="scene-sub">
                        {pileLabel}
                    </text>

                    {/* "Rain Basera" is what Delhi calls its night shelters */}
                    <text x="1298" y="204" className="scene-label">
                        Rain Basera
                    </text>
                    <text x="1298" y="230" className="scene-sub">
                        {needLabel}
                    </text>

                    {/* ================= AMAN, WHO IS TOO LATE ================= */}

                    <g className="js-rival">
                        <path
                            d="M4 406v-16q0-7 8-8l14-2 10-14q3-4 8-4h26q5 0 8 4l10 14 8 2q6 1 6 8v16z"
                            fill="#8798a8"
                        />
                        <path d="M33 380l8-11h14v11zM60 380v-11h10l8 11z" fill="#1b2f47" />
                        <circle cx="26" cy="406" r="10" fill="#0b1420" />
                        <circle cx="82" cy="406" r="10" fill="#0b1420" />
                    </g>
                    <g className="js-refused" opacity="0">
                        <path
                            d="M120 494h140l12-12 12 12h156a8 8 0 0 1 8 8v42a8 8 0 0 1-8 8H120a8 8 0 0 1-8-8v-42a8 8 0 0 1 8-8z"
                            fill="#fff"
                        />
                        <text x="126" y="519" className="scene-refused">
                            Aman was 0.3 s later
                        </text>
                        <text x="126" y="541" className="scene-note">
                            Told at once, before driving off.
                        </text>
                    </g>

                    <g className="js-car">
                        <Car />
                    </g>
                    <UnloadedBlankets />

                    <g className="js-near" fill="#0b1626">
                        {[40, 610, 1250, 1560].map((x) => (
                            <g key={x}>
                                <path
                                    d={`M${x} 560V356q0-18 18-18h16v5h-15q-13 0-13 14v203z`}
                                />
                                <path d={`M${x + 30} 338h20v8h-20z`} fill="#ffcf6b" />
                            </g>
                        ))}
                    </g>
                </>
            )}
        </svg>
    );
}
