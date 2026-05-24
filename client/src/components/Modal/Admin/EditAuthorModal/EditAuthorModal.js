import React, { useEffect, useState } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const EditAuthorModal = ({ isOpen, onClose, authorId, onAuthorUpdated }) => {
    const [login, setLogin] = useState('');
    const [name, setName] = useState('');
    const [surname, setSurname] = useState('');
    const [description, setDescription] = useState('');
    const token = localStorage.getItem('adminToken');

    useEffect(() => {
        const loadAuthor = async () => {
            if (!isOpen || !authorId) return;

            try {
                const res = await adminFetch(`http://localhost:5000/api/admin/authors/get?id=${authorId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await res.json();

                if (!data?.success) return;

                const author = data.requests;
                setLogin(author.login ?? '');
                setName(author.name ?? '');
                setSurname(author.surname ?? '');
                setDescription(author.description ?? '');
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadAuthor();
    }, [isOpen, authorId, token]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/authors/edit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ id: authorId, name, surname, description }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', { description: data.message });
                return;
            }

            if (onAuthorUpdated) {
                onAuthorUpdated();
            }

            toast.success('Автор успешно обновлён');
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
                    <h2 className="modal-title">Редактировать автора</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Логин</label>
                            <input className="form-input" type="text" value={login} disabled />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Имя</label>
                            <input
                                className="form-input"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Фамилия</label>
                            <input
                                className="form-input"
                                type="text"
                                value={surname}
                                onChange={(e) => setSurname(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Описание</label>
                            <textarea
                                className="form-input"
                                rows={4}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                            />
                        </div>

                        <button className="admin-button" type="submit">
                            Сохранить
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditAuthorModal;
