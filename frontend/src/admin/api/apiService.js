import axios from 'axios';
import { getBaseUrl } from '../../api/client';

// Admin API client — shares the same base URL as the public client.
// Base URL has NO /api suffix; individual calls include /api/... in their paths.
const api = axios.create({
    baseURL: `${getBaseUrl()}/api`,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

export default api;
