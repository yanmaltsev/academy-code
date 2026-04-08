import React, { useEffect, useState } from 'react';
import './EditHashtagsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { API_BASE_URL } from '../../../../api/api';
import { toast } from 'sonner';

const EditHashtagModal = ({ isOpen, onClose, hashtagId, onHashtagUpdated }) => {
    const [name, setName] = useState('');
    const token = localStorage.getItem('adminToken');

    useEffect(() => {
        const loadHashtag = async () => {
            if (!isOpen || !hashtagId) return;

            try {
                const hashtagsRes = await adminFetch(`${API_BASE_URL}/admin/hashtags?id=${hashtagId}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                });
                const hashtagsData = await hashtagsRes.json();

                if (!hashtagsData?.success) return;

                const hash = hashtagsData.requests;

                if (!hash) return;

                setName(hash.name ?? '');
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadHashtag();
    }, [isOpen, hashtagId]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch(`${API_BASE_URL}/admin/hashtags`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name, hashtagId }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                console.error('Ошибка:', data.message);
                return;
            }

            if (onHashtagUpdated) {
                onHashtagUpdated();
            }

            toast.success('Хэштег успешно изменен');

            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактировать должность</h2>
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

                        <button className="admin-button" type="submit">Сохранить</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditHashtagModal;