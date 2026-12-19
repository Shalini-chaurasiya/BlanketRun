import { Link } from "react-router-dom";

import {
    Layers,
    Heart
} from "lucide-react";

const Footer = () => {
    return (
        <footer className="bg-primary text-white">

            <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14">

                <div className="grid md:grid-cols-3 gap-12">

                    {/* Brand */}

                    <div>

                        <Link
                            to="/"
                            className="flex items-center gap-3 mb-5"
                        >
                            <Layers size={32} />

                            <span className="text-2xl font-bold">
                                Blanket Run
                            </span>
                        </Link>

                        <p className="text-emerald-100 leading-7">

                            Connecting communities through kindness,
                            compassion and winter donations.

                        </p>

                    </div>


                    {/* Quick Links */}

                    <div>

                        <h3 className="font-semibold text-lg mb-5">
                            Quick Links
                        </h3>

                        <div className="flex flex-col gap-3 text-emerald-100">

                            <a href="/#home" className="hover:text-white">
                                Home
                            </a>

                            <a href="/#about" className="hover:text-white">
                                About Us
                            </a>

                            <a
                                href="/#how-it-works"
                                className="hover:text-white"
                            >
                                How It Works
                            </a>

                            <a href="/#roles" className="hover:text-white">
                                Get Involved
                            </a>

                        </div>

                    </div>


                    {/* Participation */}

                    <div>

                        <h3 className="font-semibold text-lg mb-5">
                            Join Our Community
                        </h3>

                        <div className="flex flex-col gap-3 text-emerald-100">

                            <Link to="/register?role=donor" className="hover:text-white transition">
                                Become a Donor
                            </Link>

                            <Link to="/register?role=volunteer" className="hover:text-white transition">
                                Become a Volunteer
                            </Link>

                            <Link to="/register?role=collectionCentre" className="hover:text-white transition">
                                Register Collection Centre
                            </Link>

                            <Link to="/register?role=shelter" className="hover:text-white transition">
                                Register Shelter
                            </Link>

                        </div>

                    </div>

                </div>


                {/* Copyright */}

                <div className="border-t border-emerald-700 mt-10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-emerald-100">

                    <p>
                        © {new Date().getFullYear()} Blanket Run.
                        All rights reserved.
                    </p>

                    <p className="flex items-center gap-2">

                        Made with

                        <Heart
                            size={16}
                            className="text-red-400 fill-red-400"
                        />

                        for a warmer winter

                    </p>

                </div>

            </div>

        </footer>
    );
};

export default Footer;