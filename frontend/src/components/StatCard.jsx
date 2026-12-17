// Icon + big number + small label (blueprint screens 13, 21, 29)
const StatCard = ({ icon: Icon, value, label }) => (
    <div className="bg-sage rounded-2xl p-4 sm:p-5 flex items-center gap-3 sm:gap-4">

        <div className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl bg-white text-primary flex items-center justify-center">
            <Icon size={22} aria-hidden="true" />
        </div>

        <div className="min-w-0">
            <p className="text-2xl sm:text-3xl font-bold text-primary leading-none">
                {value}
            </p>
            <p className="text-sm text-gray-600 mt-1 truncate">
                {label}
            </p>
        </div>

    </div>
);

export default StatCard;
