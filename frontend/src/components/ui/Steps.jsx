// Where you are in a short sequence. `current` counts from 1.
export default function Steps({ steps, current }) {
    return (
        <ol className="flex gap-2 sm:gap-3">
            {steps.map((step, index) => (
                <li
                    key={step}
                    aria-current={index + 1 === current ? "step" : undefined}
                    className={
                        "flex-1 border-t-4 pt-2 text-sm leading-tight " +
                        (index < current ? "border-pine " : "border-rule ") +
                        (index + 1 === current ? "font-semibold" : "text-slate")
                    }
                >
                    {index + 1}. {step}
                </li>
            ))}
        </ol>
    );
}
