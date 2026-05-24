import React, { useState } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const AddCompanyModal = ({ isOpen, onClose, onCompanyCreated }) => {
    const [name, setName] = useState('');
    const token = localStorage.getItem('adminToken');

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/companies/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', { description: data.message });
                return;
            }

            setName('');

            if (onCompanyCreated && data.company) {
                onCompanyCreated(data.company);
            }

            toast.success('Компания успешно создана');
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
                    <h2 className="modal-title">Создать компанию</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Название компании</label>
                            <input
                                className="form-input"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <button className="admin-button" type="submit">
                            Создать
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default AddCompanyModal;
