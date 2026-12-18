import { RefreshCw } from "lucide-react";
import HeaderScene from "../scene/HeaderScene.jsx";
import Button from "./Button.jsx";
import LiveStamp from "./LiveStamp.jsx";

// The night band at the top of a page: title, one line about the page, the main
// action, Refresh, and when the page last loaded.
// `scene` is the role whose drawing stands on the right. `before` goes above
// the title.
export default function PageHeader({
    title,
    description,
    scene,
    before,
    action,
    source,
    live = false,
    onRefresh,
    refreshDisabled,
    width = "max-w-6xl px-4 sm:px-6 lg:px-8",
}) {
    return (
        <header className="on-night header-sky @container relative overflow-clip text-paper">
            <HeaderScene role={scene} />
            <div className={`relative mx-auto pb-8 pt-5 @2xl:min-h-47 @2xl:pt-7 ${width}`}>
                {before && <div className="mb-7">{before}</div>}
                <div className="@2xl:max-w-[52%]">
                    <h1 className="wide break-words text-2xl sm:text-3xl">{title}</h1>
                    {description && <p className="mt-1.5 text-mist">{description}</p>}
                    {(action || onRefresh) && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                            {action}
                            {onRefresh && (
                                <Button
                                    type="button"
                                    variant="quietOnNight"
                                    icon={RefreshCw}
                                    className={action ? "" : "-ml-2"}
                                    onClick={onRefresh}
                                    disabled={refreshDisabled}
                                >
                                    Refresh
                                </Button>
                            )}
                            {onRefresh && live && <LiveStamp source={source} />}
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
