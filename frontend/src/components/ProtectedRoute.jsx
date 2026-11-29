import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '../context/useAuth';
export default function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) {
        return <main className="route-loading" role="status">Loading your profile…</main>;
    }
    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }}/>;
    }
    return children;
}
