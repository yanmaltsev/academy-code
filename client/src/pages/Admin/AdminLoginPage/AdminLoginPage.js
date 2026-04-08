import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminLoginPage.css';
import { API_BASE_URL } from '../../../api/api';

const AdminLogin = () => {
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
        const response = await fetch(`${API_BASE_URL}/admin/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ password }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            setError(data.message || 'Ошибка авторизации администратора');
            return;
        }

        localStorage.setItem('adminToken', data.token);
        navigate('/admin');
        } catch (err) {
            console.error('Ошибка при авторизации администратора:', err);
            setError('Ошибка соединения с сервером');
        }
    };

    return (
        <div className="admin-login-page">
            <form className="admin-login-form" onSubmit={handleSubmit}>
                <h2>Вход в админ-панель</h2>

                {error && <div className="admin-login-error">{error}</div>}

                <div className="admin-login-field">
                    <label>Пароль</label>
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>

                <button type="submit">Войти</button>
            </form>
        </div>
    );
};

export default AdminLogin;