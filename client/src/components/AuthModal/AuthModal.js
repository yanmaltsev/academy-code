import React, { useState } from 'react';
import './AuthModal.css';

const AuthModal = ({ isOpen, onClose, onLoginSuccess }) => { // Добавляем onLoginSuccess в параметры
    const [userType, setUserType] = useState('lpr');
    const [formData, setFormData] = useState({
        login: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    login: formData.login,
                    password: formData.password,
                    userType: userType
                })
            });

            const data = await response.json();

            if (data.success) {
                console.log('Авторизация успешна:', data.user);
                localStorage.setItem('user', JSON.stringify(data.user));
                localStorage.setItem('token', data.token);
                
                if (onLoginSuccess) {
                    onLoginSuccess(data.user);
                    window.location.href = '/';
                } else {
                    onClose();
                    window.location.href = '/';
                }
            } else {
                // Если подписка истекла, перенаправляем на страницу вступления
                if (data.message === 'subscription_expired') {
                    window.location.href = '/join?subscription=expired';
                } else {
                    setError(data.message || 'Ошибка авторизации');
                }
            }
        } catch (error) {
            console.error('Ошибка при авторизации:', error);
            setError('Ошибка подключения к серверу');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setFormData({ login: '', password: '' });
        setError('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{maxWidth: '400px'}}>
            
            <div className="modal-header">
                <h2 className="modal-title">Авторизация</h2>
                <button className="close-button" onClick={handleClose}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                </button>
            </div>

            {/* Тумблер Я – ЛПР / Я – сотрудник */}
            <div className="type-toggle">
                <button 
                type="button"
                className={`toggle-option ${userType === 'lpr' ? 'active' : ''}`}
                onClick={() => setUserType('lpr')}
                >
                Я – ЛПР
                </button>
                <button 
                type="button"
                className={`toggle-option ${userType === 'employee' ? 'active' : ''}`}
                onClick={() => setUserType('employee')}
                >
                Я – сотрудник
                </button>
            </div>

            {/* Форма авторизации */}
            <form onSubmit={handleSubmit}>
                {/* Форма для ЛПР */}
                {userType === 'lpr' && (
                <div className="auth-form">
                    <div className="form-group">
                    <label className="input-label">Telegram</label>
                    <input 
                        type="text" 
                        name="login"
                        placeholder="@username"
                        className="form-input"
                        value={formData.login}
                        onChange={handleInputChange}
                        required
                    />
                    </div>
                    <div className="form-group">
                    <label className="input-label">Пароль</label>
                    <input 
                        type="password" 
                        name="password"
                        placeholder="Введите пароль"
                        className="form-input"
                        value={formData.password}
                        onChange={handleInputChange}
                        required
                    />
                    </div>
                </div>
                )}

                {/* Форма для сотрудника */}
                {userType === 'employee' && (
                <div className="auth-form">
                    <div className="form-group">
                    <label className="input-label">Логин</label>
                    <input 
                        type="text" 
                        name="login"
                        placeholder="Введите логин"
                        className="form-input"
                        value={formData.login}
                        onChange={handleInputChange}
                        required
                    />
                    </div>
                    <div className="form-group">
                    <label className="input-label">Пароль</label>
                    <input 
                        type="password" 
                        name="password"
                        placeholder="Введите пароль"
                        className="form-input"
                        value={formData.password}
                        onChange={handleInputChange}
                        required
                    />
                    </div>
                </div>
                )}

                {/* Сообщение об ошибке */}
                {error && (
                <div className="error-message">
                    {error}
                </div>
                )}

                {/* Кнопка Войти */}
                <button 
                type="submit" 
                className="login-submit-button"
                disabled={loading}
                >
                {loading ? 'Вход...' : 'Войти'}
                </button>
            </form>

            </div>
        </div>
    );
};

export default AuthModal;