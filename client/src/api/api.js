// Конфигурация API
const getApiBaseUrl = () => {
    console.log(process.env.NODE_ENV);
    // В режиме разработки используем localhost
    if (process.env.NODE_ENV === 'development') {
        return 'http://localhost:5000/api';
    }
    
    // В продакшене используем относительный путь (работает через прокси или тот же домен)
    return '/api';
};

export const API_BASE_URL = getApiBaseUrl();