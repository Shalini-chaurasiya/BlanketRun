import { PackageOpen } from "lucide-react";

// Says what is missing and offers one next step.
export default function EmptyState({ icon: Icon = PackageOpen, children, action }) {
    return (
        <div className="flex flex-col items-start gap-3 rounded-panel border border-dashed border-control/60 p-5 lg:p-7">
            <Icon size={28} strokeWidth={1.75} aria-hidden="true" className="text-slate" />
            <p className="max-w-[60ch]">{children}</p>
            {action}
        </div>
    );
}
