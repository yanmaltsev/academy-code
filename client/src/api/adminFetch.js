export const adminFetch = async (url, options = {}) => {
    const token = localStorage.getItem('adminToken');
    const isFormData = options.body instanceof FormData;
    const baseHeaders = {
        ...(options.headers || {}),
        Authorization: token ? `Bearer ${token}` : '',
    };

    if (!isFormData && !baseHeaders['Content-Type']) {
        baseHeaders['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
        ...options,
        headers: baseHeaders,
    });

    if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('adminToken');

        window.location.href = '/admin/login';

        throw new Error('Unauthorized');
    }

    return response;
};