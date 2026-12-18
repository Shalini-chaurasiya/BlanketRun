// Plain grey blocks, sized like the content they stand in for.
export function Skeleton({ className = "h-40 rounded-panel" }) {
    return <div aria-hidden="true" className={`bg-slate-tint ${className}`} />;
}

export function LoadingBlocks({ label, className, children }) {
    return (
        <div role="status" className={className}>
            <span className="sr-only">{label}</span>
            {children}
        </div>
    );
}

export function DocketSkeletons({ count = 4 }) {
    return (
        <div className="grid gap-5 xl:grid-cols-2">
            {Array.from({ length: count }, (_, index) => (
                <Skeleton key={index} className="h-72 rounded-docket sm:h-56" />
            ))}
        </div>
    );
}

export function TileSkeletons({ count, className }) {
    return (
        <div className={className}>
            {Array.from({ length: count }, (_, index) => (
                <Skeleton key={index} className="h-[6.2rem] rounded-panel" />
            ))}
        </div>
    );
}
