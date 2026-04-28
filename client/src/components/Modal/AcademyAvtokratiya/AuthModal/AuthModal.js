import React, { useState } from 'react';
import './AuthModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';
import ForgotPasswordModal from '../ForgotPasswordModal/ForgotPasswordModal'; // Импортируем новый компонент

const AuthModal = ({ isOpen, onClose, onLoginSuccess, onSwitchToRegister }) => {
    const [userType, setUserType] = useState('lpr');
    const [formData, setFormData] = useState({
        login: '',
        password: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    
    // Состояние для отображения окна восстановления вместо авторизации
    const [showForgotModal, setShowForgotModal] = useState(false);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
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
        setShowPassword(false);
        setError('');
        onClose();
    };

    const handleRegisterClick = () => {
        onClose();
        if (onSwitchToRegister) {
            onSwitchToRegister();
        }
    };

    const openForgotModal = () => {
        setShowForgotModal(true);
    };

    const closeForgotModal = () => {
        setShowForgotModal(false);
    };

    if (!isOpen) return null;

    // Показываем окно восстановления пароля вместо окна авторизации
    if (showForgotModal) {
        return (
            <ForgotPasswordModal 
                isOpen={true}
                onClose={closeForgotModal}
                onBackToAuth={closeForgotModal}
            />
        );
    }

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div 
                className="modal-content" 
                onMouseDown={(e) => e.stopPropagation()}
                style={{maxWidth: '400px'}}
            >
                <div className="modal-header">
                    <h2 className="modal-title">Авторизация</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                    </button>
                </div>

                <div className="modal-body">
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

                    <form onSubmit={handleSubmit}>
                        {userType === 'lpr' && (
                            <div className="auth-form">
                                <div className="form-group">
                                    <label className="input-label">Telegram / email</label>
                                    <input 
                                        type="text" 
                                        name="login"
                                        placeholder="@username или email"
                                        className="form-input"
                                        value={formData.login}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="input-label">Пароль</label>
                                    <div className="password-input-wrapper">
                                        <input 
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            placeholder="Введите пароль"
                                            className="form-input"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            required
                                        />
                                        <button 
                                            type="button"
                                            className="password-toggle"
                                            onClick={togglePasswordVisibility}
                                        >
                                            {showPassword ? (
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    <path d="M1 1l22 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            ) : (
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                    <div className="forgot-password-container">
                                        <button
                                            type="button"
                                            className="forgot-password-button"
                                            onClick={openForgotModal}
                                            style={{backgroundColor: "transparent",
                                                    border: "none",
                                                    color: "var(--text-gray)",
                                                    textAlign: "right",
                                                    width: "100%",
                                                    cursor: "pointer"}}
                                        >
                                            Потеряли пароль?
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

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
                                    <div className="password-input-wrapper">
                                        <input 
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            placeholder="Введите пароль"
                                            className="form-input"
                                            value={formData.password}
                                            onChange={handleInputChange}
                                            required
                                        />
                                        <button 
                                            type="button"
                                            className="password-toggle"
                                            onClick={togglePasswordVisibility}
                                        >
                                            {showPassword ? (
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    <path d="M1 1l22 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            ) : (
                                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="error-message" style={{marginBottom: '20px'}}>
                                {error}
                            </div>
                        )}

                        <button 
                            type="submit" 
                            className="button-primary-gradient login-submit-button"
                            disabled={loading}
                        >
                            {loading ? 'Вход...' : 'Войти'}
                        </button>

                        <div className="register-link-container">
                            <span className="register-text">Нет аккаунта? </span>
                            <button
                                type="button"
                                className="register-link-button"
                                onClick={handleRegisterClick}
                            >
                                Регистрация
                            </button>
                        </div>
                    </form>
                </div>    
            </div>
        </div>
    );
};

export default AuthModal;