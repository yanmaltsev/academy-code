import React, { useState, useEffect } from 'react';
import './RegisterModal.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../UI/Icon/Icon';

const RegisterModal = ({ isOpen, onClose, onRegisterSuccess, onSwitchToAuth }) => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [agreements, setAgreements] = useState({
        terms: false,
        privacy: false
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [partnerCode, setPartnerCode] = useState(null);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const partner = urlParams.get('partner');
        if (partner) {
            setPartnerCode(partner);
        }
    }, []);

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleAgreementChange = (e) => {
        const { name, checked } = e.target;
        setAgreements(prev => ({
            ...prev,
            [name]: checked
        }));
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const toggleConfirmPasswordVisibility = () => {
        setShowConfirmPassword(!showConfirmPassword);
    };

    const handleAutoLogin = async (email, password) => {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    login: email,
                    password: password,
                    userType: 'lpr'
                })
            });

            const data = await response.json();

            if (data.success) {
                localStorage.setItem('user', JSON.stringify(data.user));
                localStorage.setItem('token', data.token);
                
                if (onRegisterSuccess) {
                    onRegisterSuccess(data.user);
                }
                
                setTimeout(() => {
                    window.location.href = '/';
                }, 1000);
            }
        } catch (error) {
            console.error('Auto-login error:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!agreements.terms || !agreements.privacy) {
            setError('Необходимо согласиться с условиями');
            return;
        }

        if (!formData.name.trim()) {
            setError('Введите имя');
            return;
        }

        if (formData.name.trim().length > 20) {
            setError('Имя не должно превышать 20 символов');
            return;
        }

        if (!formData.email.trim()) {
            setError('Введите email');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            setError('Введите корректный email');
            return;
        }

        if (formData.email.trim().length > 254) {
            setError('Почта не должна превышать 254 символа');
            return;
        }

        if (!formData.password) {
            setError('Введите пароль');
            return;
        }

        if (formData.password.length < 6) {
            setError('Пароль должен содержать минимум 6 символов');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Пароли не совпадают');
            return;
        }

        setError('');
        setLoading(true);

        try {
            const requestBody = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
            };

            if (partnerCode) {
                requestBody.partner = partnerCode;
            }

            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
            });

            const data = await response.json();

            if (response.ok) {
                // Автоматический вход после регистрации
                await handleAutoLogin(formData.email, formData.password);
            } else {
                if (data.message) {
                    setError(data.message);
                } else {
                    setError('Ошибка при регистрации');
                }
            }
        } catch (error) {
            console.error('Registration error:', error);
            setError('Ошибка при регистрации. Проверьте подключение к интернету.');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setFormData({ name: '', email: '', password: '', confirmPassword: '' });
        setAgreements({ terms: false, privacy: false });
        setError('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        onClose();
    };

    const handleSwitchToAuth = () => {
        handleClose();
        if (onSwitchToAuth) {
            onSwitchToAuth();
        }
    };

    if (!isOpen) return null;

    return (
        <>
            <div className="modal-overlay" onMouseDown={handleClose}>
                <div 
                    className="modal-content" 
                    onMouseDown={(e) => e.stopPropagation()}
                    style={{maxWidth: '400px'}}
                >
                    <div className="modal-header">
                        <h2 className="modal-title">Регистрация</h2>
                        <button className="close-button" onClick={handleClose}>
                            <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                        </button>
                    </div>

                    <div className="modal-body">
                        <form onSubmit={handleSubmit}>
                            {/* Поле Имя */}
                            <div className="form-group">
                                <label className="input-label">Имя</label>
                                <input 
                                    type="text" 
                                    name="name"
                                    placeholder="Введите ваше имя"
                                    maxLength={20}
                                    className="form-input"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            {/* Поле Email */}
                            <div className="form-group">
                                <label className="input-label">Email</label>
                                <input 
                                    type="email" 
                                    name="email"
                                    placeholder="example@mail.com"
                                    className="form-input"
                                    maxLength={254}
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    required
                                />
                            </div>

                            {/* Поле Пароль */}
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

                            {/* Поле Подтверждение пароля */}
                            <div className="form-group">
                                <label className="input-label">Подтверждение пароля</label>
                                <div className="password-input-wrapper">
                                    <input 
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        placeholder="Повторите пароль"
                                        className="form-input"
                                        value={formData.confirmPassword}
                                        onChange={handleInputChange}
                                        required
                                    />
                                    <button 
                                        type="button"
                                        className="password-toggle"
                                        onClick={toggleConfirmPasswordVisibility}
                                    >
                                        {showConfirmPassword ? (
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

                            {/* Чекбоксы */}
                            <div className="agreements-group">
                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        name="terms"
                                        checked={agreements.terms}
                                        onChange={handleAgreementChange}
                                        className='checkbox-input'
                                    />
                                    <span>
                                        Согласен с <a href="/terms" target="_blank" rel="noopener noreferrer" style={{ color: '#007bff', textDecoration: 'none' }}>Пользовательским соглашением</a>
                                    </span>
                                </label>

                                <label className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        name="privacy"
                                        checked={agreements.privacy}
                                        onChange={handleAgreementChange}
                                        className='checkbox-input'
                                    />
                                    <span>
                                        Согласен на <a href="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: '#007bff', textDecoration: 'none' }}>Обработку персональных данных</a>
                                    </span>
                                </label>
                            </div>

                            {/* Сообщение об ошибке */}
                            {error && (
                                <div className="error-message" style={{ marginBottom: '20px' }}>
                                    {error}
                                </div>
                            )}

                            {/* Кнопка Зарегистрироваться */}
                            <button 
                                type="submit" 
                                className="button-primary-gradient login-submit-button"
                                disabled={loading}
                            >
                                {loading ? 'Регистрация...' : 'Зарегистрироваться'}
                            </button>

                            {/* Ссылка на авторизацию */}
                            <div className="auth-link-container">
                                <span className="auth-text">Уже есть аккаунт? </span>
                                <button
                                    type="button"
                                    className="auth-link-button"
                                    onClick={handleSwitchToAuth}
                                >
                                    Войти
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
};

export default RegisterModal;