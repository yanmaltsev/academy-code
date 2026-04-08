import React, { useState } from 'react';
import './AddBusinessTypeModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { API_BASE_URL } from '../../../../api/api';
import { toast } from 'sonner';

const AddBusinessType = ({ isOpen, onClose, onBusinessTypeAdded }) => {
    const [name, setName] = useState('');
    const token = localStorage.getItem('adminToken');

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch(`${API_BASE_URL}/admin/businessTypes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message
                });
                return;
            }

            setName('');

            if (onBusinessTypeAdded) {
                onBusinessTypeAdded();
            }

            toast.success('Тип бизнеса успешно добавлен');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        setName('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить тип бизнеса</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Название</label>
                            <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                        </div>
                        <button className="admin-button" type="submit">Добавить</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddBusinessType;