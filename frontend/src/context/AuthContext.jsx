import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import API from "../services/api.js";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchUser = async () => {
        const token = sessionStorage.getItem("token");

        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const { data } = await API.get("/auth/me");

            if (sessionStorage.getItem("token") === token) {
                setUser(data.user);
            }

        } catch (error) {

            if (
                error.response?.status === 401 &&
                sessionStorage.getItem("token") === token
            ) {
                sessionStorage.removeItem("token");
                setUser(null);
            }

            console.error("Error fetching user:", error);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUser();
    }, []);

    const register = async (formData) => {
        const { data } = await API.post(
            "/auth/register",
            formData
        );

        return data;
    };

    const login = async (formData) => {
        const { data } = await API.post(
            "/auth/login",
            formData
        );

        sessionStorage.setItem("token", data.token);

        setUser(data.user);

        return data;
    };

    const selectRole = async (role) => {
        const { data } = await API.patch(
            "/users/role",
            { role }
        );

        setUser((prev) => ({
            ...prev,
            role: data.role,
            isProfileComplete: false
        }));

        return data;
    };

    const completeProfile = async (formData) => {
        const { data } = await API.patch(
            "/users/profile",
            formData
        );

        setUser((prev) => ({
            ...prev,
            profile: data.profile,
            isProfileComplete: true
        }));

        return data;
    };

    const logout = () => {
        sessionStorage.removeItem("token");
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                loading,
                register,
                login,
                logout,
                selectRole,
                completeProfile,
                fetchUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);

export default AuthContext;