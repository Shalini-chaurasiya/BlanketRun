import { ArrowLeft } from "lucide-react";
import Button from "./Button.jsx";
import NightPage from "./NightPage.jsx";

// The frame around log in, register and the password pages.
// `caption` stands beside the form on wide screens.
export default function AuthShell({ back, caption, children }) {
    return (
        <NightPage>
            <main className="mx-auto grid w-full max-w-6xl items-start gap-x-20 px-4 py-4 sm:px-8 sm:py-8 lg:grid-cols-[28rem_1fr]">
                <div className="mx-auto w-full max-w-md rounded-docket bg-paper p-5 text-ink sm:p-8 lg:mx-0">
                    {back && (
                        <Button
                            to={back.to}
                            variant="quiet"
                            icon={ArrowLeft}
                            className="-ml-2 mb-3"
                        >
                            {back.label}
                        </Button>
                    )}
                    {children}
                </div>
                {caption && (
                    <p className="wide hidden max-w-[16em] pt-8 text-3xl text-balance lg:block">
                        {caption}
                    </p>
                )}
            </main>
        </NightPage>
    );
}
