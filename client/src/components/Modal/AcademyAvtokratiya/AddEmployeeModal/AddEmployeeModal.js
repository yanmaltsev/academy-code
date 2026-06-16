import React, { useState, useEffect } from 'react';
import './AddEmployeeModal.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../UI/Icon/Icon';
import CustomTooltip from '../../../UI/CustomTooltip/CustomTooltip';

const AddEmployeeModal = ({ isOpen, onClose, onEmployeeAdded }) => {
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    login: '',
    password: '',
    selectedPositions: [],
    pageAccess: {} // Объект для хранения прав доступа к страницам { pageId: accessId }
  });
  const [positions, setPositions] = useState([]);
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [quantity, setQuantity] = useState(0);
  const [numberEmployees, setNumberEmployees] = useState(0);

  // ID должностей руководителя
  const DIRECTOR_POSITION_IDS = [4, 5]; // Руководитель id=4 и id=5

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

  // Загружаем должности и страницы при открытии модального окна
  useEffect(() => {
    if (isOpen) {
      loadQuantityEmployees();
      loadPositions();
      loadPages();
      // Сбрасываем форму при открытии
      setFormData({
        name: '',
        surname: '',
        login: '',
        password: '',
        selectedPositions: [],
        pageAccess: {}
      });
      setMessage('');
      setShowPassword(false);
    }
  }, [isOpen]);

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
        // Фильтруем должности, исключая LPR (id=1) и эксперта (id=6)
        const filteredPositions = data.positions.filter(position => position.id !== 1 && position.id !== 6);
        setPositions(filteredPositions);
      } else {
        setMessage('Ошибка загрузки должностей');
      }
    } catch (error) {
      console.error('Ошибка загрузки должностей:', error);
      setMessage('Ошибка подключения к серверу');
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

  const loadQuantityEmployees = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees/quantity`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setQuantity(data.employeeCount);
        setNumberEmployees(data.numberEmployees);
      } else {
        setMessage('Ошибка загрузки количества сотрудников');
      }
    } catch (error) {
      console.error('Ошибка загрузки количества сотрудников:', error);
      setMessage('Ошибка подключения к серверу');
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
        // Находим страницу Автократии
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

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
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
        <CustomTooltip text={disabled ? 'Доступно только для должности «Руководитель»' : ''} position="top" width="150px">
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    // Валидация
    if (!formData.name || !formData.surname || !formData.login || !formData.password) {
      setMessage('Все поля обязательны для заполнения');
      setLoading(false);
      return;
    }

    // Проверка выбора хотя бы одной должности
    if (formData.selectedPositions.length === 0) {
      setMessage('Выберите хотя бы одну должность');
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: formData.name,
          surname: formData.surname,
          login: formData.login,
          password: formData.password,
          positions: formData.selectedPositions,
          pageAccess: formData.pageAccess // Отправляем права доступа
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage('Сотрудник успешно добавлен');
        
        setTimeout(() => {
          onClose();
          if (onEmployeeAdded) {
            onEmployeeAdded();
          }
        }, 1000);
      } else {
        setMessage(data.message || 'Ошибка добавления сотрудника');
      }
    } catch (error) {
      console.error('Ошибка добавления сотрудника:', error);
      setMessage('Ошибка подключения к серверу');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
        
        <div className="modal-header">
          <h2 className="modal-title">Добавление сотрудника</h2>
          <button 
              className="close-button" 
              onClick={onClose}
          >
              <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
          </button>
        </div>

        <div className='modal-body'>
          <form onSubmit={handleSubmit} className="add-employee-form">
            <span className='section-title'>Личные данные</span>
            <div className="add-employee-fields">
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
                <label className="input-label">Пароль</label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="form-input"
                    placeholder="Введите пароль"
                    required
                  />
                  <button 
                    type="button"
                    className="password-toggle"
                    onClick={togglePasswordVisibility}
                  >
                    {showPassword ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M1 1l22 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <span className='section-title'>Должности</span>
            <div className="add-employee-fields">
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
                </div>
              </div>
            </div>

            <span className='section-title'>Доступы</span>
            <div className="access-container">
              {/* Документы - доступен всем */}
              {groupedPages['Документы'] && groupedPages['Документы'].length > 0 && (
                <>
                  {groupedPages['Документы'].map(page => renderAccessBlock(page, false))}
                </>
              )}

              {/* Сотрудники - доступен всем */}
              {groupedPages['Сотрудники'] && groupedPages['Сотрудники'].length > 0 && (
                <>
                  {groupedPages['Сотрудники'].map(page => renderAccessBlock(page, false))}
                </>
              )}

              {/* Автократия - доступен только для руководителей */}
              {groupedPages['Автократия'] && groupedPages['Автократия'].length > 0 && (
                <>
                  {groupedPages['Автократия'].map(page => renderAccessBlock(page, !hasDirectorPosition, true))}
                </>
              )}
            </div>

            {/* Сообщение */}
            {message && (
              <div className={`add-employee-message ${message.includes('успешно') ? 'success-message' : 'error-message'}`}>
                {message}
              </div>
            )}

            {/* Кнопка добавления */}
            <div className="add-employee-actions">
              <div className="add-employee-text">
                Добавлено {quantity} из {numberEmployees} сотрудников
              </div>
              <button 
                type="submit" 
                className="button button-primary-gradient button-normal"
                disabled={loading}
              >
                {loading ? 'Добавление...' : 'Добавить'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddEmployeeModal;