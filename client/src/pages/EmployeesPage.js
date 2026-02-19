import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AddEmployeeModal from '../components/AddEmployeeModal/AddEmployeeModal';
import EditEmployeeModal from '../components/EditEmployeeModal/EditEmployeeModal';
import CustomTooltip from '../components/UI/CustomTooltip/CustomTooltip';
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
  const [expandedEmployeeId, setExpandedEmployeeId] = useState(null);
  const [employeeDetails, setEmployeeDetails] = useState({});
  const [loadingDetails, setLoadingDetails] = useState({});
  const [userAccess, setUserAccess] = useState(null);
  const [isLprOrDirector, setIsLprOrDirector] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);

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

  // Проверка должностей пользователя
  const checkUserPositions = () => {
    try {
      const user = JSON.parse(userData);
      const hasLprOrDirector = user?.positions?.some(position => 
        position?.name === 'lpr'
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
      const response = await fetch('/api/user/access', {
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

  // Проверка, есть ли доступ на изменение
  const hasEditAccess = () => {
    return isLprOrDirector || userAccess === 2;
  };

  // Проверка, есть ли доступ на просмотр
  const hasViewAccess = () => {
    return isLprOrDirector || userAccess === 1 || userAccess === 2;
  };

  useEffect(() => {
    if (accessChecked && hasViewAccess()) {
      loadEmployees();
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
      const response = await fetch('/api/employees', {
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

  // Загружаем детали сотрудника (курсы и активность)
  const loadEmployeeDetails = async (employeeId) => {
    setLoadingDetails(prev => ({ ...prev, [employeeId]: true }));
    try {
      const token = localStorage.getItem('token');
      
      // Загружаем курсы
      const coursesResponse = await fetch(`/api/employees/${employeeId}/courses-with-progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const coursesData = await coursesResponse.json();
      
      // Загружаем активность
      const activityResponse = await fetch(`/api/employees/${employeeId}/activity`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const activityData = await activityResponse.json();

      // Загружаем неназначенные курсы
      const unassignedResponse = await fetch(`/api/employees/${employeeId}/unassigned-courses`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const unassignedData = await unassignedResponse.json();

      setEmployeeDetails(prev => ({
        ...prev,
        [employeeId]: {
          courses: coursesData.success ? coursesData.courses : [],
          activity: activityData.success ? activityData.activity : [],
          unassignedCourses: unassignedData.success ? unassignedData.courses : [],
          activeTab: 'courses'
        }
      }));
    } catch (error) {
      console.error('Ошибка загрузки деталей сотрудника:', error);
    } finally {
      setLoadingDetails(prev => ({ ...prev, [employeeId]: false }));
    }
  };

  // Обработчик клика по карточке сотрудника
  const handleEmployeeClick = async (employee) => {
    if (!hasViewAccess()) return;
    
    if (expandedEmployeeId === employee.id) {
      // Сворачиваем, если уже развернут
      setExpandedEmployeeId(null);
    } else {
      // Разворачиваем и загружаем данные
      setExpandedEmployeeId(employee.id);
      await loadEmployeeDetails(employee.id);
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

  // Сбросить прогресс сотрудника
  const handleResetProgress = async (employeeId) => {
    if (!hasEditAccess()) return;
    
    if (!window.confirm('Вы уверены, что хотите сбросить прогресс сотрудника? Это действие нельзя отменить.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/${employeeId}/reset-progress`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Прогресс успешно сброшен');
        // Перезагружаем данные сотрудника
        await loadEmployeeDetails(employeeId);
      } else {
        alert('Ошибка при сбросе прогресса: ' + data.message);
      }
    } catch (error) {
      console.error('Ошибка сброса прогресса:', error);
      alert('Ошибка при сбросе прогресса');
    }
  };

  // Назначить курс сотруднику
  const handleAssignCourse = async (employeeId, courseId) => {
    if (!hasEditAccess()) return;
    
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/courses/assign', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          course_ids: [courseId],
          user_ids_to_add: [employeeId],
          user_ids_to_remove: [],
          is_multiple: false
        })
      });

      const data = await response.json();

      if (data.success) {
        // Обновляем данные сотрудника
        alert('Курс успешно назначен');
        await loadEmployees();
        await loadEmployeeDetails(employeeId);
      } else {
        console.error('Ошибка обновления назначения курсов');
      }
    } catch (error) {
      console.error('Ошибка обновления назначения курсов', error);
    }
  };

  // Переключение вкладок в развернутой карточке
  const handleTabChange = (employeeId, tab) => {
    setEmployeeDetails(prev => ({
      ...prev,
      [employeeId]: {
        ...prev[employeeId],
        activeTab: tab
      }
    }));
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

  // Форматирование даты активности
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const isToday = date.getDate() === today.getDate() &&
                    date.getMonth() === today.getMonth() &&
                    date.getFullYear() === today.getFullYear();
    
    const isYesterday = date.getDate() === yesterday.getDate() &&
                        date.getMonth() === yesterday.getMonth() &&
                        date.getFullYear() === yesterday.getFullYear();

    const time = date.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });

    if (isToday) {
      return `${time} Сегодня`;
    } else if (isYesterday) {
      return `${time} Вчера`;
    } else {
      const formattedDate = date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      return `${time} ${formattedDate}`;
    }
  };

  // Форматирование описания активности
  const formatActivityDescription = (item) => {
    if (item.type === 'test_completed') {
      const totalQuestions = item.total_questions;
      const score = item.score || 0;
      return `Сдан тест «${item.lesson_name}» (${score}/${totalQuestions})`;
    } else if (item.lesson_type === 1) {
      return `Просмотрено видео «${item.lesson_name}»`;
    } else if (item.lesson_type === 2) {
      return `Открыт файл «${item.lesson_name}»`;
    } else {
      return `Пройден урок «${item.lesson_name}»`;
    }
  };

  // Компонент круговой диаграммы прогресса
  const CircularProgress = ({ progress, size = 80, strokeWidth = 8 }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (progress / 100) * circumference;

    return (
      <div className="circular-progress-container" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="circular-progress-svg">
          {/* Фоновый круг */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#e9ecef"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Прогресс */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="var(--text-dark)"
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div className="circular-progress-text">
          <span className="circular-progress-percent">{Math.round(progress)}%</span>
        </div>
      </div>
    );
  };

  // Компонент прогресс-бара
  const ProgressBar = ({ progress, height = 8 }) => {
    return (
      <div className="progress-bar-container" style={{ height: `${height}px` }}>
        <div 
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    );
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
          <div className="header-left">
            <h1 className="h1">Сотрудники</h1>
          </div>
          
          <div className="header-right">
            <div className="search-container">
              <input
                type="text"
                placeholder="Поиск по имени/логину"
                value={searchQuery}
                onChange={handleSearchChange}
                className="form-input"
              />
            </div>
            <CustomTooltip 
              text={!canEdit ? 'Недостаточно прав' : ''}
              position="top"
              width="180px"
              delay={200}
            >
              <button 
              className="button button-primary"
              onClick={handleAddEmployee}
              disabled={!canEdit}
            >
              <svg className="add-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M20 8v6M23 11h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="add-text">Добавить</span>
            </button>
            </CustomTooltip>
          </div>
        </div>

        {loading ? (
          <div className="loading">Загрузка сотрудников...</div>
        ) : (
          filteredEmployees.length === 0 && !searchQuery ?
            <div className="not-found">
              Сотрудники пока не добавлены
            </div>
          :
          <div className="employees-grid">
            {filteredEmployees.map((employee) => {
              const isExpanded = expandedEmployeeId === employee.id;
              const details = employeeDetails[employee.id];
              const positionsText = formatEmployeePositions(employee);
              
              return (
                <React.Fragment key={employee.id}>
                  <div className={`card employee-card ${isExpanded ? 'expanded' : ''}`} onClick={() => handleEmployeeClick(employee)}>
                    <div className="employee-card-header">
                      <span className="employee-card-header-text">
                        {formatEmployeeName(employee)}, {positionsText}
                      </span>
                      <span className="employee-card-header-text">
                        Курсов назначено - {employee.user_courses_count}
                      </span>
                      <span className="employee-card-header-text">
                        Курсов пройдено - {employee.completed_courses_count}
                      </span>
                    </div>
                    
                    <p className="employee-nickname">
                      {employee.nickname || 'Никнейм не указан'}
                    </p>
                    
                    {/* Развернутая секция с прогрессом */}
                    {isExpanded && (
                      <div className="employee-card-hidden">
                        <div className='employee-card-hidden-button'>
                          <div className="type-toggle">
                            <button 
                              className={`toggle-option ${details?.activeTab === 'courses' ? 'active' : ''}`} 
                              onClick={(e) => {e.stopPropagation(); handleTabChange(employee.id, 'courses');}}
                            >
                              Курсы
                            </button>
                            <button 
                              className={`toggle-option ${details?.activeTab === 'activity' ? 'active' : ''}`} 
                              onClick={(e) => {e.stopPropagation(); handleTabChange(employee.id, 'activity');}}
                            >
                              Активность
                            </button>
                          </div>
                          <CustomTooltip 
                            text={!canEdit ? 'Недостаточно прав' : ''}
                            position="top"
                            width="180px"
                            delay={200}
                          >
                            <button 
                              className="edit-button button button-white"
                              onClick={(e) => handleEditEmployee(employee, e)}
                              disabled={!canEdit}
                            >
                              Редактировать
                            </button>
                          </CustomTooltip>
                          <CustomTooltip 
                            text={!canEdit ? 'Недостаточно прав' : ''}
                            position="top"
                            width="180px"
                            delay={200}
                          >
                            <button 
                              className="button button-white reset-progress-btn"
                              onClick={(e) => {e.stopPropagation(); handleResetProgress(employee.id);}}
                              disabled={!canEdit}
                            >
                              Сбросить прогресс
                            </button>
                          </CustomTooltip>
                        </div>
                        <div className="employee-details-section">
                          {loadingDetails[employee.id] ? (
                            <div className="loading-details">Загрузка данных...</div>
                          ) : (
                            <>
                            {details?.activeTab === 'courses' ? (
                              <div className="courses-grid-details">
                                {details.courses && details.courses.length > 0 ? (
                                  details.courses.map((course) => {
                                    // Рассчитываем прогресс обучения
                                    const lessonsProgress = course.total_lessons > 0 
                                    ? ((course.earned_scores || 0) / course.total_scores) * 100 
                                    : 0;
                                    
                                    // Рассчитываем процент прохождения уроков
                                    const videoProgress = course.total_lessons_video > 0 
                                    ? (course.completed_lessons_video / course.total_lessons_video) * 100 
                                    : 0;

                                    // Рассчитываем процент прохождения тестов
                                    const testProgress = course.total_lessons_test > 0 
                                    ? (course.completed_lessons_test / course.total_lessons_test) * 100 
                                    : 0;
                                      
                                    return (
                                      <div key={course.id} className="card course-card">
                                        <div className="course-header">
                                          <h2 className="h2" style={{marginBottom: '8px'}}>{course.name}</h2>
                                          <div className="course-progress-display">
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                              <CircularProgress 
                                                progress={videoProgress} 
                                                size={80} 
                                                strokeWidth={8} 
                                              />
                                              <div style={{width:'100%'}}>
                                                <div className="progress-label">{course.completed_lessons_video}/{course.total_lessons_video}</div>
                                                <div className="progress-label">Изучено уроков</div>
                                              </div>
                                            </div>
                                            {course.total_lessons_test !== 0 &&
                                              (<div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <CircularProgress 
                                                  progress={testProgress} 
                                                  size={80} 
                                                  strokeWidth={8} 
                                                />
                                                <div style={{width:'100%'}}>
                                                  <div className="progress-label">{course.completed_lessons_test}/{course.total_lessons_test}</div>
                                                  <div className="progress-label">Пройдено тестов</div>
                                                </div>
                                              </div>)
                                            }
                                            {course.avg_test_score_percentage !== 0 &&
                                              (<div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <CircularProgress 
                                                  progress={course.avg_test_score_percentage} 
                                                  size={80} 
                                                  strokeWidth={8} 
                                                />
                                                <div className="progress-label">Средний процент верных ответов</div>
                                              </div>)
                                            }
                                            <div className="lessons-progress-section">
                                              <div style={{ display: 'flex', gap: '10px' }}>
                                                <span className="progress-value">{Math.round(lessonsProgress)}%</span>
                                                <div style={{width:'100%'}}>
                                                  <ProgressBar progress={lessonsProgress}/>
                                                  <span className="progress-label">Прогресс обучения</span>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })
                                ) : (
                                  <div className="card">
                                    <div className="not-found">
                                      Сотруднику еще не назначены курсы
                                    </div>
                                  </div>
                                )}

                                {details.unassignedCourses && details.unassignedCourses.length > 0 && (
                                  <>
                                    {details.unassignedCourses.map((unassignedCourse) => (
                                      <div key={unassignedCourse.id} className="card unassigned-course-card">
                                        <div className="course-header">
                                          <h2 className="h2" style={{marginBottom: '8px'}}>{unassignedCourse.name}</h2>
                                          <div className="course-stats">
                                            <span className="lessons-count">{unassignedCourse.ru_name}</span>
                                          </div>
                                        </div>
                                        <div style={{display: 'flex', alignItems: 'center'}}>
                                          <CustomTooltip 
                                            text={!canEdit ? 'Недостаточно прав' : ''}
                                            position="top"
                                            width="180px"
                                            delay={200}
                                          >
                                            <button 
                                              className="button button-primary"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleAssignCourse(employee.id, unassignedCourse.id);
                                              }}
                                              disabled={!canEdit}
                                            >
                                              Назначить
                                            </button>
                                          </CustomTooltip>
                                        </div>
                                      </div>
                                    ))}
                                  </>
                                )}
                              </div>
                            ) : (
                              <div className="activity-section">
                                <div className="card">
                                  <div className="activity-list">
                                    {details.activity && details.activity.length > 0 ? (
                                      details.activity.map((item, index) => (
                                        <div key={index} className="activity-item">
                                          <div className="activity-info">
                                              <div className="activity-header">
                                              <div className="activity-title">
                                                  {formatDate(item.datetime)} - {formatActivityDescription(item)}
                                              </div>
                                              </div>
                                          </div>
                                        </div>
                                      ))
                                    ) : (
                                      <div className="not-found">
                                        Активность не найдена
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        )}
        
        {filteredEmployees.length === 0 && searchQuery && (
          <div className="not-found">
            Сотрудники по запросу "{searchQuery}" не найдены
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