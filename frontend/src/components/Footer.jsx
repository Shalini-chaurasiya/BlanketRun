import { Link } from "react-router-dom";
import Logo from "./ui/Logo.jsx";
import { onPine } from "./ui/styles.js";

const link =
    "inline-flex min-h-11 items-center underline-offset-4 hover:underline";

const Footer = () => {
    return (
        <footer className={onPine}>
            <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
                <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
                    {/* Brand */}

                    <div>
                        <Link to="/" className="inline-flex min-h-11 items-center">
                            <Logo light />
                        </Link>
                        <p className="mt-2 max-w-[38ch] text-pine-tint">
                            Donated blankets, jackets and sweaters, from collection
                            centres to the shelters that need them tonight.
                        </p>
                    </div>

                    {/* Page sections */}

                    <div>
                        <h3 className="text-lg">On this page</h3>
                        <ul className="mt-2 text-pine-tint">
                            <li>
                                <a href="/#home" className={link}>Home</a>
                            </li>
                            <li>
                                <a href="/#about" className={link}>About</a>
                            </li>
                            <li>
                                <a href="/#how-it-works" className={link}>How it works</a>
                            </li>
                            <li>
                                <a href="/#roles" className={link}>Get involved</a>
                            </li>
                        </ul>
                    </div>

                    {/* Participation */}

                    <div>
                        <h3 className="text-lg">Join</h3>
                        <ul className="mt-2 text-pine-tint">
                            <li>
                                <Link to="/select-role" className={link}>Become a donor</Link>
                            </li>
                            <li>
                                <Link to="/select-role" className={link}>Become a volunteer</Link>
                            </li>
                            <li>
                                <Link to="/select-role" className={link}>Register a collection centre</Link>
                            </li>
                            <li>
                                <Link to="/select-role" className={link}>Register a shelter</Link>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="mt-10 space-y-1 border-t border-paper/25 pt-6 text-sm text-pine-tint">
                    <p>
                        Runs on AWS Amplify, API Gateway, Lambda, DynamoDB and
                        EventBridge.
                    </p>
                    <p>Built by Shalini Chaurasiya and Siddhant Roy.</p>
                    <p>
                        Photo: Anna Evans on Unsplash, see{" "}
                        <a
                            href="/images/CREDITS.md"
                            className="underline underline-offset-4"
                        >
                            credits
                        </a>
                        .
                    </p>
                    <p>© {new Date().getFullYear()} Blanket Run. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
