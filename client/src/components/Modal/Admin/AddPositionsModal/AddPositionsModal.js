import React, { useState } from 'react';
import './AddPositionsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { API_BASE_URL } from '../../../../api/api';
import { toast } from 'sonner';

const AddPositionsModal = ({ isOpen, onClose, onPositionAdded }) => {
    const [name, setName] = useState('');
    const [descr, setDescr] = useState('');
    const [ruName, setRuName] = useState('');
    const token = localStorage.getItem('adminToken');

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch(`${API_BASE_URL}/admin/positions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ ruName, name, descr }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message
                });
                return;
            }

            setName('');
            setDescr('');
            setRuName('');

            if (onPositionAdded) {
                onPositionAdded();
            }

            toast.success('Должность успешно добавлена');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        setName('');
        setDescr('');
        setRuName('');
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить должность</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Должность</label>
                            <input className="form-input" type="text" value={ruName} onChange={(e) => setRuName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Системное название</label>
                            <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Описание</label>
                            <input className="form-input" type="text" value={descr} onChange={(e) => setDescr(e.target.value)} />
                        </div>

                        <button className="admin-button" type="submit">Добавить</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddPositionsModal;