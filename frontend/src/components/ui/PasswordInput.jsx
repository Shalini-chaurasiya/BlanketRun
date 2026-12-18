import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { control } from "./styles.js";

// A password control with a show or hide button inside it.
export default function PasswordInput(props) {
    const [showPassword, setShowPassword] = useState(false);

    return (
        <div className="relative">
            <input
                type={showPassword ? "text" : "password"}
                className={control + " pr-12"}
                {...props}
            />
            <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-control text-slate hover:text-night"
            >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
        </div>
    );
}
