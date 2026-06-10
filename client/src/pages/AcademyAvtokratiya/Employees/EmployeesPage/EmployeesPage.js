import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import AddEmployeeModal from '../../../../components/Modal/AcademyAvtokratiya/AddEmployeeModal/AddEmployeeModal';
import EditEmployeeModal from '../../../../components/Modal/AcademyAvtokratiya/EditEmployeeModal/EditEmployeeModal';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../../components/UI/Icon/Icon';
import CustomTooltip from '../../../../components/UI/CustomTooltip/CustomTooltip';
import './EmployeesPage.css';

const EmployeesPage = () => {
  document.title = `Сотрудники | Академия Автократии`;
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [userAccess, setUserAccess] = useState(null);
  const [isLprOrDirector, setIsLprOrDirector] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const userData = localStorage.getItem('user');
  const token = localStorage.getItem('token');
  
  // Проверка авторизации
  useEffect(() => {
    if (!userData || !token) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = "/";
      return;
    }
    
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = "/";
        }
      } catch (error) {
        console.error('Ошибка проверки токена:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
      }
    }
  }, [userData, token]);

  const loadUserProfile = useCallback(async () => {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/user/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();
        if (data.success) {
            setUserProfile(data.user);
        }
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
    }
  }, []);

  // Проверка должностей пользователя
  const checkUserPositions = () => {
    try {
      const user = JSON.parse(userData);
      const hasLprOrDirector = user?.positions?.some(position => 
        position?.name === 'lpr' || position?.name === 'expert'
      );
      setIsLprOrDirector(hasLprOrDirector);
      return hasLprOrDirector;
    } catch (error) {
      console.error('Ошибка проверки должностей:', error);
      return false;
    }
  };

  // Загрузка прав доступа пользователя
  const loadUserAccess = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/access`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
        const employeesAccess = data.access.find(item => item.id_page === 2);
        setUserAccess(employeesAccess?.id_access || null);
        
        const hasLprDir = checkUserPositions();
        
        // Проверяем доступ после получения всех данных
        if (!employeesAccess && !hasLprDir) {
          navigate('/');
        }
      }
      setAccessChecked(true);
    } catch (error) {
      console.error('Ошибка загрузки прав доступа:', error);
      setAccessChecked(true);
    }
  };

  useEffect(() => {
    loadUserAccess();
  }, []);

  // Проверка, есть ли доступ на изменение (права доступа)
  const hasEditPermission = useCallback(() => {
    return isLprOrDirector || userAccess === 2;
  }, [isLprOrDirector, userAccess]);

  // Проверка, есть ли активная подписка
  const hasActiveSubscription = useCallback(() => {
    if (!userProfile) return false;
    
    // Если unlimited = true, подписка активна
    if (userProfile.unlimited === true) {
      return true;
    }
    
    // Если есть дата подписки и она не просрочена
    if (userProfile.date_unsubscription) {
      const unsubscriptionDate = new Date(userProfile.date_unsubscription);
      const currentDate = new Date();
      return unsubscriptionDate >= currentDate;
    }
    
    return false;
  }, [userProfile]);

  // Проверка, есть ли полный доступ на изменение (права + подписка)
  const hasEditAccess = useCallback(() => {
    return hasEditPermission() && hasActiveSubscription();
  }, [hasEditPermission, hasActiveSubscription]);

  // Проверка, есть ли доступ на просмотр
  const hasViewAccess = () => {
    return isLprOrDirector || userAccess === 1 || userAccess === 2;
  };

  useEffect(() => {
    if (accessChecked && hasViewAccess()) {
      loadEmployees();
      loadUserProfile();
    }
  }, [accessChecked, userAccess, isLprOrDirector]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredEmployees(employees);
    } else {
      const query = searchQuery.toLowerCase().trim();
      const queryWords = query.split(/\s+/).filter(word => word.length > 0);
      
      const filtered = employees.filter(employee => {
        const name = employee.name?.toLowerCase() || '';
        const surname = employee.surname?.toLowerCase() || '';
        const nickname = employee.nickname?.toLowerCase() || '';
        
        if (queryWords.length === 1) {
          const word = queryWords[0];
          return name.includes(word) || 
            surname.includes(word) || 
            nickname.includes(word) ||
            `${name} ${surname}`.includes(word) ||
            `${surname} ${name}`.includes(word);
        }
        
        if (queryWords.length === 2) {
          const [firstWord, secondWord] = queryWords;
          
          const nameSurnameMatch = name.includes(firstWord) && surname.includes(secondWord);
          const surnameNameMatch = surname.includes(firstWord) && name.includes(secondWord);
          const anyOrderMatch = (name.includes(firstWord) && surname.includes(secondWord)) ||
                              (name.includes(secondWord) && surname.includes(firstWord));
          
          return nameSurnameMatch || surnameNameMatch || anyOrderMatch;
        }
        
        return `${name} ${surname}`.includes(query) ||
                `${surname} ${name}`.includes(query) ||
                nickname.includes(query);
      });
      
      setFilteredEmployees(filtered);
    }
  }, [searchQuery, employees]);

  // Загружаем сотрудников
  const loadEmployees = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setEmployees(data.employees);
        setFilteredEmployees(data.employees);
      } else {
        console.error('Ошибка загрузки сотрудников:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки сотрудников:', error);
    } finally {
      setLoading(false);
    }
  };

  // Открываем модальное окно для добавления сотрудника
  const handleAddEmployee = () => {
    if (!hasEditAccess()) return;
    setIsAddModalOpen(true);
  };

  // Закрытие модального окна
  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
  };

  // Загружаем сотрудников заново после добавления
  const handleEmployeeAdded = () => {
    loadEmployees();
  };

  // Выполняем поиск при изменении поля поиска
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleEditEmployee = (employee, e) => {
    e.stopPropagation();
    if (!hasEditAccess()) return;
    setSelectedEmployee(employee);
    setIsEditModalOpen(true);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
    setSelectedEmployee(null);
  };

  const handleEmployeeUpdated = () => {
    loadEmployees();
  };

  // Приводим имя к виду "Имя Фамилия"
  const formatEmployeeName = (employee) => {
    const name = employee.name || '';
    const surname = employee.surname || '';
    
    if (name && surname) {
      return `${name} ${surname}`;
    } else if (name) {
      return name;
    } else if (surname) {
      return surname;
    } else {
      return 'Не указано';
    }
  };

  // Форматируем должности для отображения
  const formatEmployeePositions = (employee) => {
    if (employee.positions && Array.isArray(employee.positions) && employee.positions.length > 0) {
      const positionNames = employee.positions
        .filter(p => p && p.ru_name)
        .map(p => p.ru_name);
      
      if (positionNames.length > 0) {
        return positionNames.join(' / ');
      }
    }
    
    if (employee.position) {
      return employee.position;
    }
    
    return 'Должность не указана';
  };

  const handleDeleteEmployee = async (employee, e) => {
    e.stopPropagation();
    
    if (!hasEditAccess()) {
      alert('Недостаточно прав для удаления');
      return;
    }

    const employeeName = formatEmployeeName(employee);
    
    if (window.confirm(`Вы уверены, что хотите уволить сотрудника ${employeeName}? Информация о сотруднике и весь его прогресс будет удален. Это действие нельзя отменить.`)) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/employees/${employee.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (data.success) {
          alert('Сотрудник успешно уволен');
          loadEmployees(); // Перезагружаем список сотрудников
        } else {
          alert(data.message || 'Ошибка удаления сотрудника');
        }
      } catch (error) {
        console.error('Ошибка удаления сотрудника:', error);
        alert('Ошибка подключения к серверу');
      }
    }
  };

  // Показываем загрузку пока проверяется доступ
  if (!accessChecked) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading">Проверка доступа...</div>
        </div>
      </div>
    );
  }

  // Если нет доступа к просмотру, не рендерим страницу
  if (!hasViewAccess()) {
    return null;
  }

  const canEdit = hasEditAccess();

  return (
    <div className="page">
      <div className="container">

        <div className="header-page">
          <div className='header-top'>
            <div className="header-left">
              <Icon url='/images/icons/employee_title.svg' width="48px" height="48px"/>
              <h1 className="h1">
                Сотрудники
              </h1>
            </div>
            <div className='header-right'>
              {hasEditPermission() ? (
                <CustomTooltip 
                  text={!hasActiveSubscription() ? 'Доступно при активной подписке' : ''} 
                  position={isMobile ? 'left' : 'bottom'} 
                  width={isMobile ? '180px' : '100%'}
                >
                  {isMobile ?
                    <span onClick={hasEditAccess() ? handleAddEmployee : undefined}>
                      <Icon url='/images/icons/add_circle.svg' width={40} height={40} />
                    </span>
                    :
                    <button 
                      className="button button-normal button-primary-gradient"
                      onClick={handleAddEmployee}
                      disabled={!hasEditAccess()}
                    >
                      <Icon url='/images/icons/plus_white.svg' width={12} height={12}/>
                      Добавить сотрудника
                    </button>
                  }
                </CustomTooltip>
              ) : null}
            </div>
          </div>
          <div className="header-bottom">
            <div className="header-actions">
              <div className="employee-search-input-wrapper">
                <span className="employee-search-prefix"><Icon url='/images/icons/search.svg' width="20px" height="20px"/></span>
                <input
                  type="text"
                  placeholder="Поиск по имени/логину"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="form-input"
                />
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="loading">Загрузка сотрудников...</div>
        ) : filteredEmployees.length === 0 ? (
          !searchQuery ? (
            <div className="not-found">
              Сотрудники пока не добавлены
            </div>
          ) : (
            <div className="not-found">
              Сотрудники по запросу "{searchQuery}" не найдены
            </div>
          )
        ) : (
          <div className='employees-section' style={{display: "flex"}}>
            {isMobile ?
              <div className='employees-cards'>
              {filteredEmployees.map((employee) => (
                <div className='employee-card' onClick={() => navigate(`/employees/${employee.id}`)} >
                  <span className='employee-name'>{formatEmployeeName(employee)}</span>
                  <span className='employee-position'>{formatEmployeePositions(employee)}</span>
                  <div className='employee-courses'>
                    <div className='employee-course' style={{display: "flex", flexDirection: "column"}}>
                      <span>Курсов назначено</span>
                      <span>{employee.user_courses_count}</span>
                    </div>
                    <div className='employee-course' style={{display: "flex", flexDirection: "column"}}>
                      <span>Курсов пройдено</span>
                      <span>{employee.completed_courses_count}</span>
                    </div>
                  </div>
                  {canEdit &&
                    <div className='employee-actions' style={{display: "flex"}}>
                      <span
                        onClick={(e) => handleDeleteEmployee(employee, e)}
                      >
                        Уволить
                      </span>
                      <span
                        onClick={(e) => handleEditEmployee(employee, e)}
                      >
                        <Icon url='/images/icons/pencil.svg' width={13} height={13} />
                      </span>
                    </div>
                  }
                </div>
              ))}
              </div>
            :<table className='employees-table'>
              <thead>
                <tr>
                  <th>ФИО</th>
                  <th>Должность</th>
                  <th>Курсов назначено</th>
                  <th>Курсов пройдено</th>
                  {canEdit && <th>Действия</th>}
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} onClick={() => navigate(`/employees/${employee.id}`)} style={{ cursor: 'pointer' }}>
                    <td>{formatEmployeeName(employee)}</td>
                    <td>{formatEmployeePositions(employee)}</td>
                    <td><strong>{employee.user_courses_count}</strong></td>
                    <td><strong>{employee.completed_courses_count}</strong></td>
                    {canEdit && 
                      <td>
                        <div>
                          <span
                            onClick={(e) => handleDeleteEmployee(employee, e)}
                          >
                            Уволить
                          </span>
                          <span
                            onClick={(e) => handleEditEmployee(employee, e)}
                          >
                            <Icon url='/images/icons/pencil.svg' width={13} height={13} />
                          </span>
                        </div>
                      </td>
                    }
                  </tr>
                ))}
              </tbody>
            </table>}
          </div>
        )}
      </div>
      
      <AddEmployeeModal 
        isOpen={isAddModalOpen && canEdit}
        onClose={handleCloseAddModal}
        onEmployeeAdded={handleEmployeeAdded}
      />

      <EditEmployeeModal 
        isOpen={isEditModalOpen && canEdit}
        onClose={handleCloseEditModal}
        employee={selectedEmployee}
        onEmployeeUpdated={handleEmployeeUpdated}
      />
    </div>
  );
};

export default EmployeesPage;