import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Accept': 'application/json',
    }
});

// kila request weka token automatically
api.interceptors.request.use((config) => {
    const token = sessionStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    const method = (config.method || '').toLowerCase();
    if (['put', 'patch', 'delete'].includes(method)) {
        config.headers['X-HTTP-Method-Override'] = method.toUpperCase();
        config.method = 'post';
    }
    
    return config;
});

// kama token expire rudi login
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            sessionStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;