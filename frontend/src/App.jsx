import { Routes, Route, Link } from "react-router-dom";

import { Toaster } from "react-hot-toast";

import Home from "./pages/Home.jsx";

const App = () => {
    return (
        <>
            <Toaster
                position="top-right"
                toastOptions={{
                    duration: 3000
                }}
            />

            <Routes>

                <Route
                    path="/"
                    element={<Home />}
                />

                <Route
                    path="/login"
                    element={
                        <div className="text-center mt-20">
                            <h1 className="text-3xl font-bold">
                                Login
                            </h1>

                            <Link to="/">Back to Home</Link>
                        </div>
                    }
                />

                <Route
                    path="/register"
                    element={
                        <div className="text-center mt-20">
                            <h1 className="text-3xl font-bold">
                                Register
                            </h1>

                            <Link to="/">Back to Home</Link>
                        </div>
                    }
                />

            </Routes>
        </>
    );
};

export default App;