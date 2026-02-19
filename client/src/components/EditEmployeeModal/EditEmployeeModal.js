import React, { useState, useEffect } from 'react';
import './EditEmployeeModal.css';

const EditEmployeeModal = ({ isOpen, onClose, employee, onEmployeeUpdated }) => {
    const [formData, setFormData] = useState({
        name: '',
        surname: '',
        login: '',
        selectedPositions: [],
        newPassword: '',
        pageAccess: {} // Объект для хранения прав доступа к страницам { pageId: accessId }
    });
    const [positions, setPositions] = useState([]);
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (isOpen) {
            loadPositions();
            loadPages();
            if (employee) {
                loadEmployeeAccess(employee.id);
                
                // Извлекаем ID должностей из массива positions сотрудника
                const employeePositionIds = employee.positions 
                    ? employee.positions.map(p => p.id).filter(id => id !== null)
                    : [];
                
                setFormData(prev => ({
                    ...prev,
                    name: employee.name || '',
                    surname: employee.surname || '',
                    login: employee.login || '',
                    selectedPositions: employeePositionIds,
                    newPassword: ''
                }));
            }
            setError('');
            setSuccess('');
        }
    }, [isOpen, employee]);

    const loadPositions = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/employees/positions', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                // Фильтруем должности, исключая LPR (id=1)
                const filteredPositions = data.positions.filter(position => position.id !== 1);
                setPositions(filteredPositions);
            }
        } catch (error) {
            console.error('Ошибка загрузки должностей:', error);
        }
    };

    const loadPages = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/platform/pages', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setPages(data.pages);
            }
        } catch (error) {
            console.error('Ошибка загрузки страниц:', error);
        }
    };

    const loadEmployeeAccess = async (employeeId) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/employees/${employeeId}/access`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                // Преобразуем массив доступа в объект для удобства
                const accessMap = {};
                data.access.forEach(item => {
                    accessMap[item.id_page] = item.id_access;
                });
                
                setFormData(prev => ({
                    ...prev,
                    pageAccess: accessMap
                }));
            }
        } catch (error) {
            console.error('Ошибка загрузки прав доступа:', error);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePositionChange = (positionId) => {
        setFormData(prev => {
            const newSelectedPositions = prev.selectedPositions.includes(positionId)
                ? prev.selectedPositions.filter(id => id !== positionId)
                : [...prev.selectedPositions, positionId];
            
            return {
                ...prev,
                selectedPositions: newSelectedPositions
            };
        });
    };

    const handleAccessChange = (pageId, accessId) => {
        setFormData(prev => {
            const newPageAccess = { ...prev.pageAccess };
            
            if (accessId === null) {
                // Если выбрано "Нет доступа", удаляем запись
                delete newPageAccess[pageId];
            } else {
                // Устанавливаем выбранный уровень доступа
                newPageAccess[pageId] = accessId;
            }
            
            return {
                ...prev,
                pageAccess: newPageAccess
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        // Проверка обязательных полей
        if (!formData.name || !formData.surname || !formData.login) {
            setError('Имя, фамилия и логин обязательны для заполнения');
            setLoading(false);
            return;
        }

        // Проверка выбора хотя бы одной должности
        if (formData.selectedPositions.length === 0) {
            setError('Выберите хотя бы одну должность');
            setLoading(false);
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/employees/${employee.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: formData.name,
                    surname: formData.surname,
                    login: formData.login,
                    positions: formData.selectedPositions,
                    password: formData.newPassword || null,
                    pageAccess: formData.pageAccess // Отправляем права доступа
                })
            });

            const data = await response.json();

            if (data.success) {
                setSuccess('Данные сотрудника успешно обновлены');
                setTimeout(() => {
                    onClose();
                    if (onEmployeeUpdated) {
                        onEmployeeUpdated();
                    }
                }, 1500);
            } else {
                setError(data.message || 'Ошибка обновления данных');
            }
        } catch (error) {
            console.error('Ошибка обновления сотрудника:', error);
            setError('Ошибка подключения к серверу');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setFormData({
            name: '',
            surname: '',
            login: '',
            selectedPositions: [],
            newPassword: '',
            pageAccess: {}
        });
        setError('');
        setSuccess('');
        onClose();
    };

    const handleDelete = async () => {
        if (window.confirm('Вы уверены, что хотите уволить этого сотрудника? Информация о сотруднике и весь его прогресс будет удален. Это действие нельзя отменить.')) {
            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/employees/${employee.id}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.success) {
                    setSuccess('Сотрудник успешно удален');
                    setTimeout(() => {
                        onClose();
                        if (onEmployeeUpdated) {
                            onEmployeeUpdated();
                        }
                    }, 1000);
                } else {
                    setError(data.message || 'Ошибка удаления сотрудника');
                }
            } catch (error) {
                console.error('Ошибка удаления сотрудника:', error);
                setError('Ошибка подключения к серверу');
            } finally {
                setLoading(false);
            }
        }
    };

    if (!isOpen || !employee) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()} style={{maxWidth: '600px'}}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактирование сотрудника</h2>
                    <button className="close-button" onClick={handleClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                </div>

                <div className='form-edit'>
                    <form onSubmit={handleSubmit}>
                        <div className="form-grid">
                            <div className="form-group">
                                <label className="input-label">Имя</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="Введите имя"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="input-label">Фамилия</label>
                                <input
                                    type="text"
                                    name="surname"
                                    value={formData.surname}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="Введите фамилию"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="input-label">Логин</label>
                                <input
                                    type="text"
                                    name="login"
                                    value={formData.login}
                                    onChange={handleInputChange}
                                    className="form-input"
                                    placeholder="Введите логин"
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="input-label">Должности</label>
                                <div className="positions-checkbox-group">
                                    {positions.length === 0 ? (
                                        <div className="no-positions">Должности не найдены</div>
                                    ) : (
                                        positions.map((position) => (
                                            <div key={position.id} className="checkbox-item">
                                                <input
                                                    type="checkbox"
                                                    id={`position-${position.id}`}
                                                    checked={formData.selectedPositions.includes(position.id)}
                                                    onChange={() => handlePositionChange(position.id)}
                                                    className="checkbox-input"
                                                />
                                                <label 
                                                    htmlFor={`position-${position.id}`}
                                                    className="checkbox-label"
                                                >
                                                    {position.ru_name}
                                                </label>
                                            </div>
                                        ))
                                    )}
                                    {formData.selectedPositions.length === 0 && (
                                        <div className="error-message" style={{marginTop:'15px'}}>Выберите хотя бы одну должность</div>
                                    )}
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="input-label">Доступ до страниц</label>
                                <table className="access-table">
                                    <thead>
                                        <tr>
                                            <th>Страница</th>
                                            <th>Нет доступа</th>
                                            <th>Просмотр</th>
                                            <th>Изменение</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pages.length === 0 ? (
                                            <tr>
                                                <td colSpan="4" className="no-data">Страницы не найдены</td>
                                            </tr>
                                        ) : (
                                            pages.map((page) => (
                                                <tr key={page.id}>
                                                    <td className="page-name">{page.name}</td>
                                                    <td className="radio-cell">
                                                        <input
                                                            type="radio"
                                                            name={`page-${page.id}`}
                                                            id={`page-${page.id}-none`}
                                                            checked={!formData.pageAccess[page.id]}
                                                            onChange={() => handleAccessChange(page.id, null)}
                                                            className="radio-input"
                                                        />
                                                    </td>
                                                    <td className="radio-cell">
                                                        <input
                                                            type="radio"
                                                            name={`page-${page.id}`}
                                                            id={`page-${page.id}-view`}
                                                            checked={formData.pageAccess[page.id] === 1}
                                                            onChange={() => handleAccessChange(page.id, 1)}
                                                            className="radio-input"
                                                        />
                                                    </td>
                                                    <td className="radio-cell">
                                                        <input
                                                            type="radio"
                                                            name={`page-${page.id}`}
                                                            id={`page-${page.id}-edit`}
                                                            checked={formData.pageAccess[page.id] === 2}
                                                            onChange={() => handleAccessChange(page.id, 2)}
                                                            className="radio-input"
                                                        />
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="form-group">
                                <label className="input-label">Новый пароль</label>
                                <div className="password-input-wrapper">
                                    <input
                                        type="text"
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleInputChange}
                                        className="form-input"
                                        placeholder="Оставьте пустым, если не меняется"
                                    />
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="error-message">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="success-message">
                                {success}
                            </div>
                        )}

                        <div style={{display: 'flex', justifyContent: 'space-between', paddingTop: '20px'}}>
                            <div>
                                <button
                                    type="button"
                                    className="button button-red"
                                    onClick={handleDelete}
                                    disabled={loading}
                                >
                                    Уволить
                                </button>
                            </div>
                            <div>
                                <button
                                    type="submit"
                                    className="button button-primary"
                                    disabled={loading}
                                >
                                    {loading ? 'Сохранение...' : 'Сохранить'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditEmployeeModal;