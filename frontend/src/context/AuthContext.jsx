import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback
} from "react";

import API from "../services/api.js";


// ================= CREATE AUTH CONTEXT =================

const AuthContext = createContext(null);


// ================= AUTH PROVIDER =================

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const [authError, setAuthError] = useState(null);


    // ================= FETCH CURRENT USER =================

    const fetchUser = useCallback(async () => {

        const token = sessionStorage.getItem("token");

        if (!token) {

            setUser(null);
            setAuthError(null);
            setLoading(false);

            return null;
        }

        try {

            setLoading(true);
            setAuthError(null);

            const { data } = await API.get("/auth/me");

            if (sessionStorage.getItem("token") === token) {

                setUser(data.user);

                return data.user;
            }

            return null;

        } catch (error) {

            if (sessionStorage.getItem("token") !== token) {
                return null;
            }

            if (error.response?.status === 401) {

                sessionStorage.removeItem("token");

                setUser(null);

            } else {

                setAuthError(
                    "Unable to load user details. Please try again."
                );
            }

            return null;

        } finally {

            setLoading(false);
        }

    }, []);


    // ================= CHECK SESSION ON REFRESH =================

    useEffect(() => {

        // Restores the session once on page load.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchUser();

    }, [fetchUser]);


    // ================= REGISTER =================

    const register = async (formData) => {

        const { data } = await API.post(
            "/auth/register",
            formData
        );

        return data;
    };


    // ================= LOGIN =================

    const login = async (formData) => {

        const { data } = await API.post(
            "/auth/login",
            formData
        );

        sessionStorage.setItem("token", data.token);

        setUser(data.user);

        setAuthError(null);

        return data;
    };


    // ================= SELECT ROLE =================

    const selectRole = async (role) => {

        const { data } = await API.patch(
            "/users/role",
            { role }
        );

        setUser((prev) => {

            if (!prev) return prev;

            return {
                ...prev,
                role: data.role,
                isProfileComplete: data.isProfileComplete ?? false
            };
        });

        return data;
    };


    // ================= COMPLETE PROFILE =================

    const completeProfile = async (formData) => {

        const { data } = await API.patch(
            "/users/profile",
            formData
        );

        setUser((prev) => {

            if (!prev) return prev;

            return {
                ...prev,
                profile: data.profile,
                isProfileComplete: data.isProfileComplete ?? true
            };
        });

        return data;
    };


    // ================= LOGOUT =================

    const logout = () => {

        sessionStorage.removeItem("token");

        setUser(null);

        setAuthError(null);

        setLoading(false);
    };


    // ================= CONTEXT VALUES =================

    return (

        <AuthContext.Provider
            value={{
                user,
                loading,
                authError,
                register,
                login,
                logout,
                selectRole,
                completeProfile,
                fetchUser,
                isAuthenticated: Boolean(user)
            }}
        >
            {children}
        </AuthContext.Provider>

    );
};


// ================= CUSTOM AUTH HOOK =================

// Kept beside its provider because the whole app imports it from here.
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider"
        );
    }

    return context;
};


export default AuthContext;