import { ArrowLeft } from "lucide-react";
import Button from "./Button.jsx";
import SimpleBar from "./SimpleBar.jsx";

// The frame around log in, register and the password pages.
// With `image` there is a picture beside the form on wide screens.
export default function AuthShell({ back, image, imageAlt, caption, children }) {
    return (
        <div className="flex min-h-dvh flex-col bg-frost text-ink">
            <SimpleBar className="max-w-5xl lg:px-12" />
            <main className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center sm:py-10">
                <div
                    className={
                        "w-full overflow-hidden rounded-panel border border-rule bg-paper " +
                        (image ? "max-w-md lg:grid lg:max-w-5xl lg:grid-cols-2" : "max-w-md")
                    }
                >
                    <div className="p-5 sm:p-8 lg:p-12">
                        {back && (
                            <Button
                                to={back.to}
                                variant="quiet"
                                icon={ArrowLeft}
                                className="-ml-2 mb-4"
                            >
                                {back.label}
                            </Button>
                        )}
                        {children}
                    </div>
                    {image && (
                        <figure className="hidden flex-col items-center justify-center gap-6 bg-pine-tint p-12 lg:flex">
                            <img
                                src={image}
                                alt={imageAlt}
                                width="900"
                                height="900"
                                className="h-auto w-full max-w-sm"
                            />
                            <figcaption className="max-w-xs text-center text-lg">
                                {caption}
                            </figcaption>
                        </figure>
                    )}
                </div>
            </main>
        </div>
    );
}
