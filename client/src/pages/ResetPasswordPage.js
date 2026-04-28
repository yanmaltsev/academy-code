import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../api/api';
import './ResetPasswordPage.css';

const ResetPasswordPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [token, setToken] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [status, setStatus] = useState('verifying');
    const [userLoaded, setUserLoaded] = useState(false);

    useEffect(() => {
        loadUserProfile();
        const tokenParam = searchParams.get('token');
        if (!tokenParam) {
            setStatus('error');
            setMessage('Отсутствует токен сброса пароля');
            return;
        }
        setToken(tokenParam);
        verifyToken(tokenParam);
    }, [searchParams]);

    const loadUserProfile = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setUserLoaded(true);
                setUser(null);
                return;
            }
            
            const response = await fetch(`${API_BASE_URL}/user/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setUser(data.user);
            } else {
                setUser(null);
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
            setUser(null);
        } finally {
            setUserLoaded(true);
        }
    };

    const verifyToken = async (tokenParam) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/verify-reset-token?token=${tokenParam}`);
            const data = await response.json();

            if (response.ok && data.success) {
                setStatus('ready');
            } else {
                setStatus('error');
                setMessage(data.message || 'Недействительный или просроченный токен');
            }
        } catch (error) {
            console.error('Ошибка проверки токена:', error);
            setStatus('error');
            setMessage('Ошибка подключения к серверу');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            setMessage('Пароли не совпадают');
            return;
        }

        if (newPassword.length < 6) {
            setMessage('Пароль должен содержать минимум 6 символов');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    token: token,
                    newPassword: newPassword
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                setStatus('success');
                setMessage(data.message);
            } else {
                setMessage(data.message || 'Ошибка сброса пароля');
            }
        } catch (error) {
            console.error('Ошибка сброса пароля:', error);
            setMessage('Ошибка подключения к серверу');
        } finally {
            setLoading(false);
        }
    };

    // Показываем загрузку, пока не загрузили информацию о пользователе
    if (!userLoaded || status === 'verifying') {
        return (
            <div className="page">
                <div className="container">
                    <div className="reset-password-card not-found">
                        Проверка токена...
                    </div>
                </div>
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className={user ? 'page' : 'page-unauthorized'}>
                <div className={user ? 'container' : 'container-unauthorized'}>
                    <div className={`reset-password-card ${user ? 'reset-password-card-authorized' : ''}`}>
                        <h1 className='h1'>Ошибка</h1>
                        <p>{message}</p>
                        <button className="button button-primary-gradient button-normal" onClick={() => navigate('/')}>
                            {user ? "На главную" : "Перейти на страницу входа"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (status === 'success') {
        return (
            <div className={user ? 'page' : 'page-unauthorized'}>
                <div className={user ? 'container' : 'container-unauthorized'}>
                    <div className={`reset-password-card ${user ? 'reset-password-card-authorized' : ''}`}>
                        <h1 className='h1'>Пароль успешно изменен!</h1>
                        <button className="button button-normal button-primary-gradient" onClick={() => navigate('/')}>
                            {user ? "На главную" : "Перейти на страницу входа"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={user ? 'page' : 'page-unauthorized'}>
            <div className={user ? 'container' : 'container-unauthorized'}>
                <div className={`reset-password-card ${user ? 'reset-password-card-authorized' : ''}`}>
                    <h1 className='h1'>Создание нового пароля</h1>
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Новый пароль</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="form-input"
                                placeholder="Введите новый пароль"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="input-label">Подтверждение пароля</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className="form-input"
                                placeholder="Подтвердите новый пароль"
                                required
                            />
                        </div>

                        {message && (
                            <div className={`message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                                {message}
                            </div>
                        )}

                        <button 
                            type="submit" 
                            className="button button-normal button-primary-gradient"
                            disabled={loading}
                        >
                            {loading ? 'Сохранение...' : 'Установить новый пароль'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default ResetPasswordPage;