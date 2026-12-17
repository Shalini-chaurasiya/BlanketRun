import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Layers } from "lucide-react";

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);

    const navLinks = [
        { name: "Home", path: "/#home" },
        { name: "About", path: "/#about" },
        { name: "How It Works", path: "/#how-it-works" },
        { name: "Get Involved", path: "/#roles" }
    ];

    return (
        <nav className="bg-primary text-white sticky top-0 z-50 shadow-md">

            <div className="max-w-7xl mx-auto px-6 lg:px-10">

                <div className="flex justify-between items-center h-20">

                    {/* Logo */}

                    <Link
                        to="/"
                        className="flex items-center gap-3"
                    >
                        <Layers size={34} />

                        <span className="text-2xl font-bold">
                            Blanket Run
                        </span>
                    </Link>

                    {/* Desktop Navigation */}

                    <div className="hidden lg:flex items-center gap-8">

                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.path}
                                className="hover:text-amber-300 transition duration-300"
                            >
                                {link.name}
                            </a>
                        ))}

                    </div>

                    {/* Authentication Buttons */}

                    <div className="hidden lg:flex items-center gap-4">

                        <Link
                            to="/login"
                            className="border border-white px-5 py-2 rounded-lg hover:bg-white hover:text-primary transition"
                        >
                            Login
                        </Link>

                        <Link
                            to="/register"
                            className="bg-white text-primary px-5 py-2 rounded-lg font-semibold hover:bg-amber-100 transition"
                        >
                            Register
                        </Link>

                    </div>

                    {/* Mobile Menu Button */}

                    <button
                        className="lg:hidden"
                        onClick={() => setIsOpen(!isOpen)}
                        aria-label="Toggle navigation"
                        aria-expanded={isOpen}
                    >
                        {isOpen ? <X /> : <Menu />}
                    </button>

                </div>

                {/* Mobile Navigation */}

                {isOpen && (
                    <div className="lg:hidden flex flex-col gap-5 pb-6">

                        {navLinks.map((link) => (
                            <a
                                key={link.name}
                                href={link.path}
                                onClick={() => setIsOpen(false)}
                                className="hover:text-amber-300"
                            >
                                {link.name}
                            </a>
                        ))}

                        <Link
                            to="/login"
                            onClick={() => setIsOpen(false)}
                        >
                            Login
                        </Link>

                        <Link
                            to="/register"
                            onClick={() => setIsOpen(false)}
                            className="bg-white text-primary text-center py-3 rounded-lg font-semibold"
                        >
                            Register
                        </Link>

                    </div>
                )}

            </div>
        </nav>
    );
};

export default Navbar;