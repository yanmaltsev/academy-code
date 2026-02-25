export const adminFetch = async (url, options = {}) => {
    const token = localStorage.getItem('adminToken');

    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
            Authorization: token ? `Bearer ${token}` : '',
        },
    });

    if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('adminToken');

        window.location.href = '/admin/login';

        throw new Error('Unauthorized');
    }

    return response;
};