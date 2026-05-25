import React, { useCallback, useEffect, useState } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import '../AddAuthorModal/AddAuthorModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import Select from 'react-select';

const formatUserLabel = (user) => {
    const fullName = [user.surname, user.name].filter(Boolean).join(' ');
    const company = user.company_name ? ` (${user.company_name})` : '';
    return fullName ? `${fullName} — ${user.login}${company}` : user.login;
};

const PromoteUserToAuthorModal = ({ isOpen, onClose, onAuthorAdded }) => {
    const [user, setUser] = useState(null);
    const [userList, setUserList] = useState([]);
    const [description, setDescription] = useState('');
    const [image, setImage] = useState(null);
    const [loading, setLoading] = useState(true);
    const token = localStorage.getItem('adminToken');

    const loadUsers = useCallback(async () => {
        setLoading(true);

        try {
            const res = await adminFetch(
                'http://localhost:5000/api/admin/authors/users-without-description',
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            const data = await res.json();

            if (data.success) {
                const formatted = data.requests.map((u) => ({
                    value: u.id,
                    label: formatUserLabel(u),
                }));
                setUserList(formatted);
            }
        } catch (e) {
            console.error('Ошибка при загрузке пользователей:', e);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!isOpen) return;
        loadUsers();
    }, [isOpen, loadUsers]);

    const resetForm = () => {
        setUser(null);
        setDescription('');
        setImage(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!user?.value) {
            toast.error('Выберите пользователя');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('id', user.value);
            formData.append('description', description);
            if (image) {
                formData.append('image', image);
            }

            const response = await adminFetch('http://localhost:5000/api/admin/authors/promote', {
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

            resetForm();

            if (onAuthorAdded) {
                onAuthorAdded();
            }

            toast.success('Пользователь назначен автором');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Автор из пользователя</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="adminLoading">Загрузка...</div>
                    ) : userList.length === 0 ? (
                        <p className="author-promote-empty">
                            Нет пользователей без описания. Все уже являются авторами или список пуст.
                        </p>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="input-label">Пользователь</label>
                                <Select
                                    className="custom-select"
                                    classNamePrefix="select"
                                    value={user}
                                    onChange={setUser}
                                    options={userList}
                                    isSearchable
                                    isClearable
                                    placeholder="Выберите пользователя"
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
                                <label className="input-label">Фото</label>
                                <input
                                    className="form-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImage(e.target.files[0])}
                                />
                            </div>

                            <button className="admin-button" type="submit">
                                Назначить автором
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PromoteUserToAuthorModal;
