import {
    Car,
    Centre,
    Home,
    IndiaGate,
    LotusTemple,
    QutubMinar,
    Shelter,
    SignatureBridge,
} from "./parts.jsx";

// The drawings have their road at y = 408. This scales one, stands it on the
// road at y = 180 and puts its left edge (`from`) at x.
const at = (x, scale, from = 0) =>
    `translate(${x - from * scale} ${180 - 408 * scale}) scale(${scale})`;

function ArrivingCar({ x }) {
    return (
        <g transform={at(x, 0.8)}>
            <g className="drive-in">
                <Car loaded />
            </g>
        </g>
    );
}

// What stands on the road for each role
const road = {
    volunteer: (
        <>
            <g transform={at(260, 0.58, 660)}>
                <SignatureBridge />
            </g>
            <ArrivingCar x={200} />
        </>
    ),
    shelter: (
        <>
            <ArrivingCar x={170} />
            <g transform={at(390, 0.95, 1298)}>
                <Shelter lit />
            </g>
        </>
    ),
    collectionCentre: (
        <>
            <g transform={at(150, 1, 106)}>
                <Centre />
            </g>
            <g transform={at(440, 0.8)}>
                <Car loaded beam={false} />
            </g>
        </>
    ),
    donor: (
        <>
            <g transform={at(170, 0.95)}>
                <Home />
            </g>
            <g transform={at(440, 0.8)}>
                <Car beam={false} />
            </g>
        </>
    ),
};

const FLAKES = [
    [40, 60], [96, 24], [150, 96], [214, 40], [276, 12], [330, 70], [392, 30],
    [450, 8], [502, 62], [560, 26], [604, 88], [628, 44], [70, 130], [352, 112],
];

// A strip of Delhi at the right of every page header. Decoration only.
export default function HeaderScene({ role }) {
    return (
        <svg
            aria-hidden="true"
            viewBox="0 0 640 190"
            preserveAspectRatio="xMaxYMax meet"
            className="pointer-events-none absolute bottom-0 right-0 h-28 overflow-visible @2xl:h-32 @5xl:h-44"
        >
            <g fill="#3b5474">
                <g transform={at(20, 0.8, 462)}>
                    <IndiaGate />
                </g>
                <g transform={at(330, 0.8, 1026)}>
                    <LotusTemple />
                </g>
                <g transform={at(590, 0.6, 1526)}>
                    <QutubMinar />
                </g>
            </g>
            {/* Runs past both edges, so it spans the whole header */}
            <path d="M-3000 180h6000v10h-6000z" fill="#0c1726" />
            <path
                d="M-3000 185h6000"
                stroke="#f4d27a"
                strokeWidth="1.5"
                strokeDasharray="20 20"
            />
            {/* On narrow headers the title needs this space */}
            <g className="@max-2xl:hidden">
                {road[role]}
                <g fill="#fff" opacity=".7">
                    {FLAKES.map(([x, y], i) => (
                        <circle key={x} cx={x} cy={y} r={1.2 + (i % 3) * 0.5} />
                    ))}
                </g>
            </g>
        </svg>
    );
}
