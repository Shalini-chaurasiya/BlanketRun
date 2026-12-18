import { Car, Centre, Home, Shelter } from "./parts.jsx";

// [viewBox, drawing]
const art = {
    volunteer: ["-6 300 130 118", <Car key="art" loaded beam={false} />],
    shelter: ["1290 238 230 172", <Shelter key="art" lit />],
    collectionCentre: ["98 262 274 148", <Centre key="art" />],
    donor: ["-8 240 260 170", <Home key="art" />],
};

// A small drawing for each role. Decoration only.
export default function RoleArt({ role, className = "" }) {
    const [viewBox, drawing] = art[role];

    return (
        <svg
            aria-hidden="true"
            viewBox={viewBox}
            preserveAspectRatio="xMidYMax meet"
            className={className}
        >
            {drawing}
        </svg>
    );
}
