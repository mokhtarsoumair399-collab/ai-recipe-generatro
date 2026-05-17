import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const tokenStore = {
    get: () => localStorage.getItem('accessToken'),
    set: (token) => localStorage.setItem('accessToken', token),
    clear: () => localStorage.removeItem('accessToken')
};

api.interceptors.request.use(
    (config) => {
        const token = tokenStore.get();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

let refreshPromise = null;

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            !originalRequest?._retry &&
            !originalRequest?.url?.includes('/auth/login') &&
            !originalRequest?.url?.includes('/auth/register') &&
            !originalRequest?.url?.includes('/auth/refresh')
        ) {
            originalRequest._retry = true;

            try {
                refreshPromise =
                    refreshPromise ||
                    api.post('/auth/refresh').then((response) => {
                        tokenStore.set(response.data.accessToken);
                        return response.data.accessToken;
                    });

                const token = await refreshPromise;
                refreshPromise = null;
                originalRequest.headers.Authorization = `Bearer ${token}`;
                return api(originalRequest);
            } catch (refreshError) {
                refreshPromise = null;
                tokenStore.clear();
                window.dispatchEvent(new Event('auth:logout'));
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export const authApi = {
    register: (payload) => api.post('/auth/register', payload).then((res) => res.data),
    login: (payload) => api.post('/auth/login', payload).then((res) => res.data),
    refresh: () => api.post('/auth/refresh').then((res) => res.data),
    logout: () => api.post('/auth/logout').then((res) => res.data),
    me: () => api.get('/auth/me').then((res) => res.data),
    updatePreferences: (payload) => api.put('/auth/preferences', payload).then((res) => res.data)
};

export const recipeApi = {
    list: (params) => api.get('/recipes', { params }).then((res) => res.data),
    get: (id) => api.get(`/recipes/${id}`).then((res) => res.data),
    generate: (payload) => api.post('/recipes/generate', payload).then((res) => res.data),
    favorite: (id, isFavorite) => api.patch(`/recipes/${id}/favorite`, { isFavorite }).then((res) => res.data),
    remove: (id) => api.delete(`/recipes/${id}`).then((res) => res.data)
};

export const pantryApi = {
    list: (params) => api.get('/pantry', { params }).then((res) => res.data),
    create: (payload) => api.post('/pantry', payload).then((res) => res.data),
    update: (id, payload) => api.put(`/pantry/${id}`, payload).then((res) => res.data),
    remove: (id) => api.delete(`/pantry/${id}`).then((res) => res.data)
};

export const mealPlanApi = {
    list: (params) => api.get('/meal-plans', { params }).then((res) => res.data),
    save: (payload) => api.post('/meal-plans', payload).then((res) => res.data),
    remove: (id) => api.delete(`/meal-plans/${id}`).then((res) => res.data)
};

export const shoppingListApi = {
    list: () => api.get('/shopping-list').then((res) => res.data),
    create: (payload) => api.post('/shopping-list', payload).then((res) => res.data),
    setChecked: (id, isChecked) => api.patch(`/shopping-list/${id}/checked`, { isChecked }).then((res) => res.data),
    remove: (id) => api.delete(`/shopping-list/${id}`).then((res) => res.data),
    clearChecked: () => api.delete('/shopping-list/checked').then((res) => res.data),
    addCheckedToPantry: () => api.post('/shopping-list/add-checked-to-pantry').then((res) => res.data)
};

export const dashboardApi = {
    get: () => api.get('/dashboard').then((res) => res.data)
};

export const apiErrorMessage = (error, fallback = 'Something went wrong') =>
    error.response?.data?.message || error.message || fallback;

export const showApiError = (error, fallback) => toast.error(apiErrorMessage(error, fallback));

export default api;
