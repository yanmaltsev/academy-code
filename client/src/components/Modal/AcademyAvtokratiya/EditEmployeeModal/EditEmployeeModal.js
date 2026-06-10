import React, { useState, useEffect } from 'react';
import './EditEmployeeModal.css';
import CustomTooltip from '../../../UI/CustomTooltip/CustomTooltip';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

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

    // ID должностей руководителя
    const DIRECTOR_POSITION_IDS = [4, 5];

    // Проверяем, есть ли среди выбранных должностей руководитель
    const hasDirectorPosition = formData.selectedPositions.some(id => DIRECTOR_POSITION_IDS.includes(id));

    const categoryIcons = {
        'Документы': '/images/icons/document_page_employee.svg',
        'Сотрудники': '/images/icons/employees_page_employee.svg',
        'Автократия': '/images/icons/avtokratiya_page_employee.svg'
    };

    // Группируем страницы по категориям
    const groupedPages = {
        'Документы': pages.filter(page => page.name === 'Документы'),
        'Сотрудники': pages.filter(page => page.name === 'Сотрудники'),
        'Автократия': pages.filter(page => page.name === 'Автократия'),
    };

    useEffect(() => {
        if (isOpen) {
            loadPositions();
            loadPages();
            if (employee) {
                loadEmployeeAccess(employee.id);
                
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
            const response = await fetch(`${API_BASE_URL}/employees/positions`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                const filteredPositions = data.positions.filter(position => position.id !== 1 && position.id !== 6);
                setPositions(filteredPositions);
            }
        } catch (error) {
            console.error('Ошибка загрузки должностей:', error);
        }
    };

    const loadPages = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/platform/pages`, {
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
            const response = await fetch(`${API_BASE_URL}/employees/${employeeId}/access`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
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
            
            // Проверяем, был ли выбран руководитель и стал ли не выбран
            const wasDirectorSelected = prev.selectedPositions.some(id => DIRECTOR_POSITION_IDS.includes(id));
            const isDirectorSelectedNow = newSelectedPositions.some(id => DIRECTOR_POSITION_IDS.includes(id));
            
            let newPageAccess = { ...prev.pageAccess };
            
            // Если руководитель был выбран, а теперь не выбран - удаляем права доступа к Автократии
            if (wasDirectorSelected && !isDirectorSelectedNow) {
                const avtokratiyaPage = pages.find(page => page.name === 'Автократия');
                if (avtokratiyaPage) {
                    delete newPageAccess[avtokratiyaPage.id];
                }
            }
            
            return {
                ...prev,
                selectedPositions: newSelectedPositions,
                pageAccess: newPageAccess
            };
        });
    };

    const handleAccessChange = (pageId, accessId) => {
        setFormData(prev => {
            const newPageAccess = { ...prev.pageAccess };
            
            if (accessId === null) {
                delete newPageAccess[pageId];
            } else {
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

        if (!formData.name || !formData.surname || !formData.login) {
            setError('Имя, фамилия и логин обязательны для заполнения');
            setLoading(false);
            return;
        }

        if (formData.selectedPositions.length === 0) {
            setError('Выберите хотя бы одну должность');
            setLoading(false);
            return;
        }

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/employees/${employee.id}`, {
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
                    pageAccess: formData.pageAccess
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

    // Функция для рендера блока доступа для страницы
    const renderAccessBlock = (page, disabled = false, hideModify = false) => {
        const currentAccess = formData.pageAccess[page.id];
        
        return (
            <div key={page.id} className="access-block">
                <div className="access-block-title">
                    <Icon 
                        width="20px" 
                        height="20px" 
                        url={categoryIcons[page.name]}
                        className="category-icon"
                    />
                    {page.name}
                </div>
                <CustomTooltip text={disabled ? 'Доступно только для должности «Руководитель»' : ''} position="top" width="140px">
                    <div className="access-options">
                        <label className={`access-option ${disabled ? 'disabled' : ''}`} style={{display:"flex",gap:"10px"}}>
                            <input
                                type="radio"
                                name={`page-${page.id}`}
                                checked={!currentAccess}
                                onChange={() => handleAccessChange(page.id, null)}
                                className="radio-input"
                                disabled={disabled}
                            />
                            <span className="radio-label">Нет доступа</span>
                        </label>
                        <label className={`access-option ${disabled ? 'disabled' : ''}`} style={{display:"flex",gap:"10px"}}>
                            <input
                                type="radio"
                                name={`page-${page.id}`}
                                checked={currentAccess === 1}
                                onChange={() => handleAccessChange(page.id, 1)}
                                className="radio-input"
                                disabled={disabled}
                            />
                            <span className="radio-label">Просмотр</span>
                        </label>
                        {!hideModify && (
                            <label className={`access-option ${disabled ? 'disabled' : ''}`} style={{display:"flex",gap:"10px"}}>
                                <input
                                    type="radio"
                                    name={`page-${page.id}`}
                                    checked={currentAccess === 2}
                                    onChange={() => handleAccessChange(page.id, 2)}
                                    className="radio-input"
                                    disabled={disabled}
                                />
                                <span className="radio-label">Изменение</span>
                            </label>
                        )}
                    </div>
                </CustomTooltip>
            </div>
        );
    };

    if (!isOpen || !employee) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактирование сотрудника</h2>
                    <button 
                        className="close-button" 
                        onClick={handleClose}
                    >
                        <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                    </button>
                </div>

                <div className='modal-body'>
                    <form onSubmit={handleSubmit} className='form-edit'>
                        <span className='section-title'>Личные данные</span>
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

                            <div className="form-group" style={{marginBottom:"0px"}}>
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

                        <span className='section-title'>Должности</span>
                        <div className="form-grid">
                            <div className="form-group" style={{marginBottom:"0px", marginTop:"-10px"}}>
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
                        </div>

                        <span className='section-title'>Доступы</span>
                        <div className="access-container">
                            {/* Документы - доступен всем, с правом изменения */}
                            {groupedPages['Документы'].length > 0 && (
                                <>
                                    {groupedPages['Документы'].map(page => renderAccessBlock(page, false, false))}
                                </>
                            )}

                            {/* Сотрудники - доступен всем, с правом изменения */}
                            {groupedPages['Сотрудники'].length > 0 && (
                                <>
                                    {groupedPages['Сотрудники'].map(page => renderAccessBlock(page, false, false))}
                                </>
                            )}

                            {/* Автократия - доступен только для руководителей, без права "Изменение" */}
                            {groupedPages['Автократия'].length > 0 && (
                                <>
                                    {groupedPages['Автократия'].map(page => renderAccessBlock(page, !hasDirectorPosition, true))}
                                </>
                            )}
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

                        <button
                            type="submit"
                            className="button button-primary-gradient button-normal"
                            disabled={loading}
                        >
                            {loading ? 'Сохранение...' : 'Сохранить'}
                        </button>
                    </form>
                </div>  
            </div>
        </div>
    );
};

export default EditEmployeeModal;