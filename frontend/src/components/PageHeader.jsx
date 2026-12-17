// Big dark-green title + one-line grey subtitle, with an optional slot on the right
const PageHeader = ({ title, subtitle, children }) => (
    <div className="flex flex-wrap items-start justify-between gap-3">

        <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold text-primary break-words">
                {title}
            </h1>

            {subtitle && (
                <p className="text-gray-500 mt-1">
                    {subtitle}
                </p>
            )}
        </div>

        {children}

    </div>
);

export default PageHeader;
