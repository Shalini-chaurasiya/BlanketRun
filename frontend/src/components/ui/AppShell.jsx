// The frame around every dashboard. `nav` renders the desktop sidebar and the
// phone tab bar; the bottom padding keeps content clear of that bar.
export default function AppShell({ bar, nav, children }) {
    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-frost pb-[calc(3.5rem+env(safe-area-inset-bottom))] text-ink lg:pb-0">
            {bar}
            <div className="flex min-h-0 flex-1">
                {nav}
                <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain">
                    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}
