import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import AuthContext from './authContext';
import api from '../services/api';
import { apiErrorMessage } from '../services/errors';
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [serviceError, setServiceError] = useState('');
    const clearServiceError = useCallback(() => setServiceError(''), []);
    useEffect(() => {
        let active = true;
        api.get('/api/auth/me')
            .then(({ data }) => {
            if (active) {
                setUser(data.user);
                setServiceError('');
            }
        })
            .catch((error) => {
            if (active) {
                setUser(null);
                setServiceError(axios.isAxiosError(error) && error.response?.status === 401
                    ? ''
                    : apiErrorMessage(error, 'Could not connect to the CampusSphere API.'));
            }
        })
            .finally(() => {
            if (active)
                setLoading(false);
        });
        return () => { active = false; };
    }, []);
    const value = useMemo(() => ({
        user,
        loading,
        serviceError,
        setUser,
        clearServiceError,
    }), [user, loading, serviceError, clearServiceError]);
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
