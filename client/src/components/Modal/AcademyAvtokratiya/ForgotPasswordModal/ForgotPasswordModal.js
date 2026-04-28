import React, { useState } from 'react';
import './ForgotPasswordModal.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const ForgotPasswordModal = ({ isOpen, onClose, onBackToAuth }) => {
    const [resetEmail, setResetEmail] = useState('');
    const [resetMessage, setResetMessage] = useState('');
    const [resetLoading, setResetLoading] = useState(false);

    const handleForgotPassword = async () => {
        if (!resetEmail) {
            setResetMessage('Введите email');
            return;
        }

        setResetLoading(true);
        setResetMessage('');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email: resetEmail })
            });

            const data = await response.json();

            if (data.success) {
                setResetMessage('Письмо для сброса пароля отправлено на ваш email');
                setTimeout(() => {
                    onClose();
                    setResetEmail('');
                    setResetMessage('');
                }, 3000);
            } else {
                setResetMessage(data.message || 'Ошибка отправки письма');
            }
        } catch (error) {
            console.error('Ошибка сброса пароля:', error);
            setResetMessage('Ошибка подключения к серверу');
        } finally {
            setResetLoading(false);
        }
    };

    const handleClose = () => {
        setResetEmail('');
        setResetMessage('');
        onClose();
    };

    const handleBackToAuth = () => {
        setResetEmail('');
        setResetMessage('');
        onBackToAuth();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()} style={{maxWidth: "450px"}}>
                <div className="modal-header">
                    <h2 className="modal-title">Восстановление пароля</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                    </button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label className="input-label">Email</label>
                        <input
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            className="form-input"
                            placeholder="Введите ваш email"
                        />
                    </div>

                    {resetMessage && (
                        <div className={`message ${resetMessage.includes('отправлено') ? 'success-message' : 'error-message'}`}>
                            {resetMessage}
                        </div>
                    )}

                    <div className="reset-buttons" style={{marginTop: "20px", display: "flex", gap: "10px", justifyContent:"space-between"}}>
                        <button 
                            className="button button-white button-normal"
                            onClick={handleBackToAuth}
                        >
                            К авторизации
                        </button>
                        <button 
                            className="button button-primary-gradient button-normal"
                            onClick={handleForgotPassword}
                            disabled={resetLoading}
                        >
                            {resetLoading ? 'Отправка...' : 'Отправить'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForgotPasswordModal;