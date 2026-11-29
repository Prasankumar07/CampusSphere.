import axios from 'axios';
export function apiErrorMessage(error, fallback) {
    if (axios.isAxiosError(error)) {
        return error.response?.data?.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
}
