import React, { useEffect, useState, useCallback } from 'react';
import '../AddPositionsModal/AddPositionsModal.css';
import './AddAuthorModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import Select from 'react-select';
import AddCompanyModal from '../AddCompanyModal/AddCompanyModal';
import PromoteUserToAuthorModal from '../PromoteUserToAuthorModal/PromoteUserToAuthorModal';

const AddAuthorModal = ({ isOpen, onClose, onAuthorAdded }) => {
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [surname, setSurname] = useState('');
    const [description, setDescription] = useState('');
    const [company, setCompany] = useState(null);
    const [companyList, setCompanyList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isAddCompanyOpen, setIsAddCompanyOpen] = useState(false);
    const [isPromoteUserOpen, setIsPromoteUserOpen] = useState(false);
    const [image, setImage] = useState(null);
    const token = localStorage.getItem('adminToken');

    const loadCompanies = useCallback(async () => {
        setLoading(true);

        try {
            const res = await adminFetch('http://localhost:5000/api/admin/getCompanies', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const data = await res.json();

            if (data.success) {
                const formatted = data.requests
                    .filter((c) => c.name !== 'Название компании')
                    .map((c) => ({
                        value: c.id,
                        label: c.name,
                    }));
                setCompanyList(formatted);
            }
        } catch (e) {
            console.error('Ошибка при загрузке компаний:', e);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!isOpen) return;
        loadCompanies();
    }, [isOpen, loadCompanies]);

    const resetForm = () => {
        setLogin('');
        setPassword('');
        setName('');
        setSurname('');
        setDescription('');
        setCompany(null);
        setIsAddCompanyOpen(false);
        setIsPromoteUserOpen(false);
        setImage(null);
    };

    const handleAuthorPromoted = () => {
        setIsPromoteUserOpen(false);

        if (onAuthorAdded) {
            onAuthorAdded();
        }

        resetForm();
        onClose();
    };

    const handleCompanyCreated = (newCompany) => {
        setIsAddCompanyOpen(false);

        const option = {
            value: newCompany.id,
            label: newCompany.name,
        };

        setCompanyList((prev) => {
            if (prev.some((c) => c.value === option.value)) return prev;
            return [...prev, option];
        });
        setCompany(option);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!company?.value) {
            toast.error('Выберите компанию');
            return;
        }

        if (!image) {
            toast.error('Выберите фото автора');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('login', login);
            formData.append('password', password);
            formData.append('name', name);
            formData.append('surname', surname);
            formData.append('description', description);
            formData.append('id_company', company.value);
            formData.append('image', image);

            const response = await adminFetch('http://localhost:5000/api/admin/authors/add', {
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

            toast.success('Автор успешно добавлен');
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

    if (isAddCompanyOpen) {
        return (
            <AddCompanyModal
                isOpen={true}
                onClose={() => setIsAddCompanyOpen(false)}
                onCompanyCreated={handleCompanyCreated}
            />
        );
    }

    if (isPromoteUserOpen) {
        return (
            <PromoteUserToAuthorModal
                isOpen={true}
                onClose={() => setIsPromoteUserOpen(false)}
                onAuthorAdded={handleAuthorPromoted}
            />
        );
    }

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить автора</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="adminLoading">Загрузка...</div>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="admin-button author-promote-btn"
                                onClick={() => setIsPromoteUserOpen(true)}
                            >
                                Создать автора из существующего пользователя
                            </button>
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="input-label">Компания</label>
                                <Select
                                    className="custom-select"
                                    classNamePrefix="select"
                                    value={company}
                                    onChange={setCompany}
                                    options={companyList}
                                    isSearchable
                                    isClearable
                                    menuPlacement="bottom"
                                    placeholder="Выберите компанию"
                                />
                                <button
                                    type="button"
                                    className="admin-button author-company-add-btn"
                                    onClick={() => setIsAddCompanyOpen(true)}
                                >
                                    Создать новую компанию
                                </button>
                            </div>
                            <div className="form-group">
                                <label className="input-label">Логин</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={login}
                                    onChange={(e) => setLogin(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="input-label">Пароль</label>
                                <input
                                    className="form-input"
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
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
                                <label className="input-label">Фото</label>
                                <input
                                    className="form-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImage(e.target.files[0])}
                                    required
                                />
                            </div>

                            <button className="admin-button" type="submit">
                                Добавить
                            </button>
                        </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddAuthorModal;
