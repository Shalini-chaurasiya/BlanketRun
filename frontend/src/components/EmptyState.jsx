// Icon + one friendly line + optional action
const EmptyState = ({ icon: Icon, message, action }) => (
    <div className="flex flex-col items-center text-center py-10 px-4">

        <div className="h-14 w-14 rounded-full bg-sage text-primary flex items-center justify-center mb-4">
            <Icon size={26} aria-hidden="true" />
        </div>

        <p className="text-gray-600 max-w-xs leading-6">
            {message}
        </p>

        {action && <div className="mt-4">{action}</div>}

    </div>
);

export default EmptyState;
