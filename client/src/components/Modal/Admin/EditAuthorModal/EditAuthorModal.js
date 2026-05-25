import React, { useEffect, useState } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import './EditAuthorModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

const EditAuthorModal = ({ isOpen, onClose, authorId, onAuthorUpdated }) => {
    const [login, setLogin] = useState('');
    const [name, setName] = useState('');
    const [surname, setSurname] = useState('');
    const [description, setDescription] = useState('');
    const [image, setImage] = useState(null);
    const [photoKey, setPhotoKey] = useState(Date.now());
    const token = localStorage.getItem('adminToken');

    useEffect(() => {
        const loadAuthor = async () => {
            if (!isOpen || !authorId) return;

            try {
                const res = await adminFetch(`http://localhost:5000/api/admin/authors/get?id=${authorId}`, {
                    headers: {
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
                setImage(null);
                setPhotoKey(Date.now());
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadAuthor();
    }, [isOpen, authorId, token]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const formData = new FormData();
            formData.append('id', authorId);
            formData.append('name', name);
            formData.append('surname', surname);
            formData.append('description', description);
            if (image) {
                formData.append('image', image);
            }

            const response = await adminFetch('http://localhost:5000/api/admin/authors/edit', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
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
        setImage(null);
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
                        <div className="form-group author-photo-preview">
                            <label className="input-label">Текущее фото</label>
                            <img
                                className="author-edit-photo"
                                src={`${imageBaseUrl}/users/${authorId}.png?t=${photoKey}`}
                                alt=""
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = `${imageBaseUrl}/users/profile_default.svg`;
                                }}
                            />
                        </div>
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
                        <div className="form-group">
                            <label className="input-label">Новое фото</label>
                            <input
                                className="form-input"
                                type="file"
                                accept="image/*"
                                onChange={(e) => setImage(e.target.files[0])}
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
