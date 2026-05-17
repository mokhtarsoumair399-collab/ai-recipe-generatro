/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, apiErrorMessage, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const bootstrap = async () => {
            try {
                const session = await authApi.refresh();
                tokenStore.set(session.accessToken);
                if (mounted) setUser(session.user);
            } catch {
                tokenStore.clear();
                if (mounted) setUser(null);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        const handleExternalLogout = () => {
            tokenStore.clear();
            setUser(null);
        };

        window.addEventListener('auth:logout', handleExternalLogout);
        bootstrap();

        return () => {
            mounted = false;
            window.removeEventListener('auth:logout', handleExternalLogout);
        };
    }, []);

    const login = async (email, password) => {
        try {
            const session = await authApi.login({ email, password });
            tokenStore.set(session.accessToken);
            setUser(session.user);
            return { success: true };
        } catch (error) {
            return { success: false, message: apiErrorMessage(error, 'Unable to sign in') };
        }
    };

    const register = async (name, email, password) => {
        try {
            const session = await authApi.register({ name, email, password });
            tokenStore.set(session.accessToken);
            setUser(session.user);
            return { success: true };
        } catch (error) {
            return { success: false, message: apiErrorMessage(error, 'Unable to create account') };
        }
    };

    const logout = async () => {
        try {
            await authApi.logout();
        } finally {
            tokenStore.clear();
            setUser(null);
        }
    };

    const updateUser = (nextUser) => {
        setUser(nextUser);
    };

    const value = useMemo(() => ({
        user,
        loading,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user
    }), [user, loading]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
