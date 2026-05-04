// ─── Shared API base URL ──────────────────────────────────────────────────────
// Set VITE_API_URL in Vercel → Settings → Environment Variables
// e.g. https://skinmart-backend.onrender.com  (no trailing slash, no /api suffix)

export const getBaseUrl = () => {
    const u = import.meta.env.VITE_API_URL;
    if (u != null && String(u).trim() !== '') {
        return String(u).replace(/\/$/, '');
    }
    if (import.meta.env.DEV) {
        // In development, Vite proxy handles /api → localhost:5000
        return '';
    }
    console.error(
        '[SkinMart] VITE_API_URL is not set. ' +
        'Add it in Vercel → Settings → Environment Variables. ' +
        'API calls will fail.'
    );
    return '';
};

// ─── Universal fetch wrapper ──────────────────────────────────────────────────
export async function fetchApi(path, options = {}) {
    const base = getBaseUrl();
    const url = base ? `${base}${path}` : path;
    const token = localStorage.getItem('token');

    const defaultHeaders = {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
    };

    const config = {
        method: options.method || 'GET',
        headers: { ...defaultHeaders, ...options.headers },
    };

    if (options.body && typeof options.body === 'object') {
        config.body = JSON.stringify(options.body);
    } else if (options.body) {
        config.body = options.body;
    }

    let res;
    try {
        res = await fetch(url, config);
    } catch (e) {
        throw new Error(`Network error (${url}): ${e.message}. Is the backend running?`);
    }

    const text = await res.text();
    let json;
    try {
        json = text ? JSON.parse(text) : {};
    } catch {
        throw new Error(
            `Bad response (${res.status}) from server — not JSON. ${text.slice(0, 120)}`
        );
    }

    if (!res.ok || json.success !== true) {
        throw new Error(json.message || `Request failed (${res.status})`);
    }

    return json.data;
}
