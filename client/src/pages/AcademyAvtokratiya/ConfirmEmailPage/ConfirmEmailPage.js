import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../../api/api';
import './ConfirmEmailPage.css';

const ConfirmEmailPage = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('');

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    // Проверка авторизации
    useEffect(() => {
        if (!userData || !token) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
            return;
        }
        
        if (token) {
            try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            const expiryDate = new Date(payload.exp * 1000);
            const currentDate = new Date();
            
            if (currentDate > expiryDate) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = "/";
            }
            } catch (error) {
            console.error('Ошибка проверки токена:', error);
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
            }
        }
    }, [userData, token]);

    useEffect(() => {
        const tokenConfirm = searchParams.get('token');
        
        if (!tokenConfirm) {
            setStatus('error');
            setMessage('Отсутствует токен подтверждения');
            return;
        }

        const confirmEmail = async () => {
            try {
                const response = await fetch(`${API_BASE_URL}/auth/confirm-email?token=${tokenConfirm}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                    }
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    setStatus('success');
                    setMessage(data.message || 'Email успешно подтвержден!');
                } else {
                    setStatus('error');
                    setMessage(data.message || 'Ошибка при подтверждении email');
                }
            } catch (error) {
                console.error('Error confirming email:', error);
                setStatus('error');
                setMessage('Ошибка подключения к серверу');
            }
        };

        confirmEmail();
    }, [searchParams, navigate]);

    return (
        <div className="page">
            <div className="container">           
                {status === 'success' && (
                    <>
                        <div className='confirm-info'>
                            <h1 className='h1'>Email подтвержден</h1>
                            <button 
                                className="button button-normal button-primary-gradient"
                                onClick={() => {
                                    navigate('/');
                                    window.location.reload();
                                }}
                            >
                                Перейти на главную
                            </button>
                        </div>
                    </>
                )}
                
                {status === 'error' && (
                    <>
                        <div className='confirm-info'>
                            <h1 className='h1'>Ошибка подтверждения</h1>
                            <span>{message}</span>
                            <div className='button-actions'>
                                <button 
                                    className="button button-normal button-primary-gradient"
                                    onClick={() => {
                                        const userData = localStorage.getItem('user');
                                        if (userData) {
                                            const user = JSON.parse(userData);
                                            fetch(`${API_BASE_URL}/auth/resend-confirmation`, {
                                                method: 'POST',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                },
                                                body: JSON.stringify({ email: user.login })
                                            });
                                            alert('Письмо отправлено повторно');
                                        }
                                    }}
                                >
                                    Отправить письмо повторно
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ConfirmEmailPage;