// Drawings shared by the landing page, the log in pages and the dashboards.
// They keep the coordinates of the landing scene: the road surface is y = 408.
// Class names starting with "js-" are what NightHero animates.

// Bottom blanket first
const BLANKETS = ["#8f2a3b", "#f1e3c6", "#2f7a55"];

const SNOW = "#f3f7fa";
const LIT = "#ffcf6b";
const UNLIT = "#3c4f6b";

const MAIN_CABLES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const BACK_CABLES = [0, 1, 2, 3, 4];

const SHELTER_WINDOWS = [
    { x: 1330, y: 292, width: 36, height: 34 },
    { x: 1386, y: 292, width: 36, height: 34 },
    { x: 1442, y: 292, width: 36, height: 34 },
    { x: 1380, y: 346, width: 48, height: 62 },
];

// x 462 to 566
export function IndiaGate() {
    return (
        <path d="M462 410v-92h8v-12h12v-9h52v9h12v12h8v92h-30v-54q0-16-16-16t-16 16v54z" />
    );
}

// x 1026 to 1142
export function LotusTemple() {
    return (
        <path d="M1066 410q-34-18-40-46 24 4 36 18-6-28 8-50 18 14 22 38 4-30 22-50 18 20 22 50 4-24 22-38 14 22 8 50 12-14 36-18-6 28-40 46z" />
    );
}

// x 1526 to 1570
export function QutubMinar() {
    return (
        <path d="M1526 410l7-76h-4v-6h5l4-62h-3v-5h4l4-46h-2v-5h3l3-28h6l3 28h3v5h-2l4 46h4v5h-3l4 62h5v6h-4l7 76z" />
    );
}

// Delhi's Signature Bridge, x 660 to 1268. The pylon leans away from the river
// span, then bends upright.
export function SignatureBridge() {
    return (
        <>
            <g stroke="#b9cadb" strokeWidth="1.6" opacity=".85">
                {MAIN_CABLES.map((i) => (
                    <path key={i} d={`M${912 - i * 2.6} ${142 + i * 8}L${1268 - i * 26} 410`} />
                ))}
                {BACK_CABLES.map((i) => (
                    <path key={i} d={`M${896 - i * 4} ${146 + i * 9}L${660 + i * 13} 410`} />
                ))}
            </g>
            <path
                d="M900 124l22-6-6 40-26 92 46 160h-26l-46-158 2-20z"
                fill="#dce5ec"
            />
            <path d="M900 124l22-6-3 22-23 6z" fill={LIT} />
        </>
    );
}

// x 106 to 364
export function Centre() {
    return (
        <>
            <rect x="296" y="274" width="34" height="28" fill="#24405c" />
            <path d="M120 408V312h230v96z" fill="#c9674b" />
            <path d="M106 314h258v-14H106z" fill="#8f4330" />
            <path
                d="M106 301q10-9 30-8 40-7 90-3 60-6 108 2 24-1 30 9z"
                fill={SNOW}
            />
            <path d="M144 408v-66h90v66z" fill="#ffd98a" />
            <path d="M262 338h64v32h-64z" fill="#ffd98a" />
            {BLANKETS.map((fill, i) => (
                <rect
                    key={fill}
                    className="js-pile"
                    x="152"
                    y={392 - i * 16}
                    width="70"
                    height="15"
                    rx="7"
                    fill={fill}
                />
            ))}
        </>
    );
}

// x 1298 to 1512
export function Shelter({ lit = false }) {
    return (
        <>
            <path d="M1310 408V270h190v138z" fill="#e6ddcb" />
            <path d="M1298 272h214v-16h-214z" fill="#7d8b99" />
            <path
                d="M1298 257q12-9 34-8 50-6 88-2 48-4 72 3 16 0 20 7z"
                fill={SNOW}
            />
            {SHELTER_WINDOWS.map((box) => (
                <rect
                    key={box.x}
                    {...box}
                    className="js-window"
                    fill={lit ? LIT : UNLIT}
                />
            ))}
        </>
    );
}

// A donor's home with blankets by the door, x 0 to 244
export function Home() {
    return (
        <>
            <path d="M22 408V318h150v90z" fill="#4d7f8f" />
            <path d="M6 322l91-68 91 68z" fill="#2c4f60" />
            <path d="M0 324l97-74 97 74-12 2-85-62-85 62z" fill={SNOW} />
            <path d="M42 408v-60h40v60z" fill={LIT} />
            <path d="M108 342h44v34h-44z" fill={LIT} />
            <path d="M130 342v34M108 359h44" stroke="#4d7f8f" strokeWidth="3" />
            {BLANKETS.map((fill, i) => (
                <rect
                    key={fill}
                    x={182 + i * 2}
                    y={396 - i * 13}
                    width="58"
                    height="12"
                    rx="6"
                    fill={fill}
                />
            ))}
        </>
    );
}

function Wheel({ cx }) {
    return (
        <g className="js-wheel">
            <circle cx={cx} cy="404" r="12" fill="#0b1420" />
            <circle cx={cx} cy="404" r="6" fill="#b9cadb" />
            <path
                d={`M${cx - 6} 404h12M${cx} 398v12`}
                stroke="#0b1420"
                strokeWidth="2"
            />
        </g>
    );
}

// x 0 to 118, and the headlight beam to 306
export function Car({ loaded = false, beam = true }) {
    return (
        <>
            {beam && (
                <>
                    <defs>
                        <linearGradient id="beam" x1="0" x2="1">
                            <stop offset="0" stopColor="#ffe9a8" stopOpacity=".75" />
                            <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
                        </linearGradient>
                    </defs>
                    <path
                        className="js-beam"
                        d="M116 384l190-30v66l-190-18z"
                        fill="url(#beam)"
                    />
                </>
            )}
            <g className="js-body">
                {/* The top of the pile is loaded first */}
                {[...BLANKETS].reverse().map((fill, i) => (
                    <rect
                        key={fill}
                        className="js-roof"
                        x="28"
                        y={338 - i * 10}
                        width="54"
                        height="10"
                        rx="4"
                        fill={fill}
                        opacity={loaded ? 1 : 0}
                    />
                ))}
                <path
                    d="M0 404v-20q0-8 9-9l10-1 12-20q3-5 9-5h34q6 0 10 5l13 20 12 2q9 1 9 9v19z"
                    fill="#ffc24a"
                />
                <path d="M33 372l8-14h16v14zM63 372v-14h12l10 14z" fill="#1b2f47" />
                <path d="M110 381h8v7h-8z" fill="#fff6d8" />
            </g>
            <Wheel cx={28} />
            <Wheel cx={90} />
        </>
    );
}

// Blankets on their way from the roof into the shelter
export function UnloadedBlankets() {
    return BLANKETS.map((fill, i) => (
        <rect
            key={fill}
            className="js-drop"
            x="1158"
            y={318 + i * 10}
            width="54"
            height="10"
            rx="4"
            fill={fill}
            opacity="0"
        />
    ));
}
