import Panel from "./Panel.jsx";
import { clock } from "./format.js";

// Time-stamped lines built from rows the page already has.
// items: [{ id, at, text }]
export default function ActivityList({ title = "Recent activity", items, limit = 6 }) {
    const recent = items
        .filter((item) => clock(item.at))
        .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
        .slice(0, limit);

    if (!recent.length) return null;

    return (
        <Panel title={title}>
            <ol className="divide-y divide-rule">
                {recent.map((item) => (
                    <li
                        key={item.id}
                        className="grid gap-x-4 py-2.5 sm:grid-cols-[7.5rem_1fr]"
                    >
                        <time
                            dateTime={item.at}
                            className="text-sm tabular-nums text-slate sm:pt-px"
                        >
                            {clock(item.at)}
                        </time>
                        <span>{item.text}</span>
                    </li>
                ))}
            </ol>
        </Panel>
    );
}
