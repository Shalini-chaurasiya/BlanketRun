import { useState } from "react";

const KEY = "snow";

// Whether snow falls. The choice lasts for the visit, on every page.
export default function useSnow() {
    const [snowing, setSnowing] = useState(
        () => sessionStorage.getItem(KEY) !== "off",
    );

    const toggle = () => {
        sessionStorage.setItem(KEY, snowing ? "off" : "on");
        setSnowing(!snowing);
    };

    return [snowing, toggle];
}
