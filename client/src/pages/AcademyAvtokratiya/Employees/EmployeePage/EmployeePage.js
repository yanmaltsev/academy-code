import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { API_BASE_URL } from '../../../../api/api';
import CircularProgress from '../../../../components/UI/CircularProgress/CircularProgress';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import Icon from '../../../../components/UI/Icon/Icon';
import './EmployeePage.css';

const EmployeesPage = () => {
  document.title = `Сотрудники | Академия Автократии`;
  const { employeeId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [employeeDetails, setEmployeeDetails] = useState({});
  const [userAccess, setUserAccess] = useState(null);
  const [isLprOrDirector, setIsLprOrDirector] = useState(false);
  const [accessChecked, setAccessChecked] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [userProfile, setUserProfile] = useState(null);
  const [avatarVersion, setAvatarVersion] = useState(Date.now());

  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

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
        setAvatarVersion(Date.now());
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
      setLoading(true);
    }
    finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserAccess();
  }, []);

  // Проверка, есть ли доступ на изменение
  const hasEditAccess = useCallback(() => {
    // Проверяем возможность редактирования по подписке
    let hasSubscriptionAccess = false;
    
    if (userProfile) {
      // Если unlimited = true, доступ есть
      if (userProfile.unlimited === true) {
        hasSubscriptionAccess = true;
      }
      // Если есть дата подписки и она не просрочена
      else if (userProfile.date_unsubscription) {
        const unsubscriptionDate = new Date(userProfile.date_unsubscription);
        const currentDate = new Date();
        // Если дата подписки больше или равна текущей дате
        if (unsubscriptionDate >= currentDate) {
          hasSubscriptionAccess = true;
        }
      }
    }
    
    // Доступ на редактирование есть только если есть права И есть доступ по подписке
    return (isLprOrDirector || userAccess === 2) && hasSubscriptionAccess;
  }, [isLprOrDirector, userAccess, userProfile]);

  // Проверка, есть ли доступ на просмотр
  const hasViewAccess = () => {
    return isLprOrDirector || userAccess === 1 || userAccess === 2;
  };

  useEffect(() => {
    if (accessChecked && hasViewAccess()) {
      loadEmployeeDetails(employeeId);
      loadUserProfile();
    }
  }, [accessChecked, userAccess, isLprOrDirector]);

  // Загружаем детали сотрудника (курсы и активность)
  const loadEmployeeDetails = async (employeeId) => {
    try {
      const token = localStorage.getItem('token');

      // Загружаем информацию о сотруднике
      const employeeResponse = await fetch(`${API_BASE_URL}/employees/${employeeId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const employeeData = await employeeResponse.json();
      
      // Загружаем курсы
      const coursesResponse = await fetch(`${API_BASE_URL}/employees/${employeeId}/courses-with-progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const coursesData = await coursesResponse.json();
      
      // Загружаем активность
      const activityResponse = await fetch(`${API_BASE_URL}/employees/${employeeId}/activity`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const activityData = await activityResponse.json();

      // Загружаем неназначенные курсы
      const unassignedResponse = await fetch(`${API_BASE_URL}/employees/${employeeId}/unassigned-courses`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const unassignedData = await unassignedResponse.json();

      console.log(employeeData.employee)

      setEmployeeDetails(prev => ({
        ...prev,
        employee: employeeData.success ? employeeData.employee : [],
        courses: coursesData.success ? coursesData.courses : [],
        activity: activityData.success ? activityData.activity : [],
        unassignedCourses: unassignedData.success ? unassignedData.courses : [],
        activeTab: 'courses'
      }));
    } catch (error) {
      console.error('Ошибка загрузки деталей сотрудника:', error);
    } finally {
      setLoading(false);
    }
  };

  // Сбросить прогресс сотрудника
  const handleResetProgress = async (employeeId) => {
    if (!hasEditAccess()) return;
    
    if (!window.confirm('Вы уверены, что хотите сбросить прогресс сотрудника? Это действие нельзя отменить.')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}/reset-progress`, {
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

  // Сбросить прогресс сотрудника по конкретному курсу
  const handleResetCourseProgress = async (employeeId, courseId, courseName) => {
    if (!hasEditAccess()) return;
    
    if (!window.confirm(`Вы уверены, что хотите сбросить прогресс сотрудника по курсу "${courseName}"?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}/reset-course-progress/${courseId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Прогресс по курсу успешно сброшен');
        await loadEmployeeDetails(employeeId);
      } else {
        alert('Ошибка при сбросе прогресса: ' + data.message);
      }
    } catch (error) {
      console.error('Ошибка сброса прогресса:', error);
      alert('Ошибка при сбросе прогресса');
    }
  };

  // Снять курс с сотрудника
  const handleUnassignCourse = async (employeeId, courseId, courseName) => {
    if (!hasEditAccess()) return;
    
    if (!window.confirm(`Вы уверены, что хотите снять курс "${courseName}" с сотрудника?`)) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/employees/${employeeId}/unassign-course/${courseId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        alert('Курс успешно снят с сотрудника');
        await loadEmployeeDetails(employeeId);
      } else {
        alert('Ошибка при снятии курса: ' + data.message);
      }
    } catch (error) {
      console.error('Ошибка снятия курса:', error);
      alert('Ошибка при снятии курса');
    }
  };

  // Назначить курс сотруднику
  const handleAssignCourse = async (employeeId, courseId) => {
    if (!hasEditAccess()) return;
    
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_BASE_URL}/courses/assign`, {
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
    const name = employee?.name || '';
    const surname = employee?.surname || '';
    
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
    if (employee?.positions && Array.isArray(employee?.positions) && employee?.positions.length > 0) {
      const positionNames = employee?.positions
        .filter(p => p && p.ru_name)
        .map(p => p.ru_name);
      
      if (positionNames.length > 0) {
        return positionNames.join(' / ');
      }
    }
    
    if (employee?.position) {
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

  const handleBack = () => {
    navigate(`/employees`);
  };

  const canEdit = hasEditAccess();

  return (
    <div className="page">
      <div className="container">
        {loading ? (
            <div className="loading">Загрузка информации о сотруднике...</div>
        ):(
            <div className='employee-section'>
                <div className='employee-header'>
                  <div className='back-section' onClick={handleBack}>
                    <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                    <span className="back-navigation__text">Назад</span>
                  </div>
                  <div className='employee-header-info'>
                    <div className='employee-info-section'>
                        <img 
                          style={{borderRadius: "50px"}} 
                          src={`${imageBaseUrl}/users/${employeeId}.png?v=${avatarVersion}`}
                          width="48px" 
                          height="48px"
                          onError={(e) => {
                            e.target.src = '/images/icons/employee.svg';
                          }}
                        />
                        <div className='employee-info'>
                            <span className='employee-name'>{formatEmployeeName(employeeDetails?.employee)}</span>
                            <span className='employee-positions'>{formatEmployeePositions(employeeDetails?.employee)}</span>
                        </div>
                    </div>
                    <div className='employee-stats'>
                        <div className='courses-section'>
                            <div className='course-block'>
                                <span>{employeeDetails?.employee?.completed_courses_count}</span>
                                <span>Курсов пройдено</span>
                            </div>
                            <div className='course-block'>
                                <span>{employeeDetails?.employee?.user_courses_count}</span>
                                <span>Курсов назначено</span>
                            </div>
                        </div>
                        <CircularProgress 
                            progress={employeeDetails?.employee?.user_courses_count > 0 ? (employeeDetails?.employee?.completed_courses_count / employeeDetails?.employee?.user_courses_count * 100) : 0}
                            size={isMobile ? 110 : 130} 
                            strokeWidth={isMobile ? 16 : 20} 
                            progressColor="linear-gradient(135deg, #FEC700, #BE7C00)"
                            isGradient={true}
                            fontSize={isMobile ? '24px' : '32px'}
                        />
                    </div>
                  </div>
                </div>

                <div className="employee-courses">
                    {employeeDetails?.courses && employeeDetails?.courses.length > 0 && (
                        employeeDetails?.courses.map((course) => {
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
                            <div key={course.id} className="employee-course-card">
                              <div className="employee-course-header">
                                <span>{course.name}</span>
                                <div className="employee-progress-section">
                                  <ProgressBar progress={lessonsProgress}/>
                                  <span>{Math.round(lessonsProgress)}%</span>
                                </div>
                              </div>
                              <div className="employee-course-progress-display">
                                <div className='progress-display'>
                                  <CircularProgress 
                                  progress={videoProgress} 
                                  size={80} 
                                  strokeWidth={8} 
                                  />
                                    <div className="progress-label">
                                      <span>{course.completed_lessons_video}/{course.total_lessons_video}</span>
                                      <span>Изучено уроков</span>
                                    </div>
                                </div>
                                {course.total_lessons_test > 0 &&
                                  <div className='progress-display'>
                                    <CircularProgress 
                                      progress={testProgress} 
                                      size={80} 
                                      strokeWidth={8} 
                                    />
                                    <div className="progress-label">
                                      <span>{course.completed_lessons_test}/{course.total_lessons_test}</span>
                                      <span>Пройдено тестов</span>
                                    </div>
                                  </div>
                                }
                                {course.avg_test_score_percentage > 0 &&
                                  <div className='progress-display'>
                                    <CircularProgress 
                                        progress={course.avg_test_score_percentage} 
                                        size={80} 
                                        strokeWidth={8} 
                                    />
                                    <div className="progress-label">
                                      <span>Средний % верных ответов</span>
                                    </div>
                                  </div>
                                }
                              </div>
                              {canEdit &&
                                (<div className='employee-course-actions'>
                                  <button
                                    className='button button-normal button-white'
                                    onClick={() => handleResetCourseProgress(employeeId, course.id, course.name)}>
                                      Сбросить прогресс
                                  </button>
                                  <button
                                    className='button button-normal button-primary'
                                    onClick={() => handleUnassignCourse(employeeId, course.id, course.name)}>
                                      Снять курс
                                  </button>
                                </div>)
                              }
                            </div>
                            );
                        })
                    )}

                    {employeeDetails?.unassignedCourses && employeeDetails?.unassignedCourses.length > 0 && (
                        employeeDetails?.unassignedCourses
                        .filter((course, index, self) => 
                        index === self.findIndex((c) => c.id === course.id)
                        ).map((unassignedCourse) => (
                            <div key={unassignedCourse.id} className="employee-course-card">
                                <div className="employee-course-header">
                                    <span>{unassignedCourse.name}</span>
                                    {canEdit &&
                                        <button 
                                            className="button button-normal button-primary-gradient"
                                            onClick={(e) => {
                                            e.stopPropagation();
                                            handleAssignCourse(employeeId, unassignedCourse.id);
                                            }}
                                            disabled={!canEdit}
                                        >
                                            Назначить
                                        </button>
                                    }
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="employee-activity">
                    <span class="course-activity-title">
                        <Icon width={24} height={24} url="/images/icons/activity.svg" /> 
                        Активность
                    </span>
                    {employeeDetails?.activity && employeeDetails?.activity.length > 0 ? (
                        <table class="course-activity-table">
                            <thead>
                                <tr>
                                    <th>Дата и время</th>
                                    <th>Действия</th>
                                </tr>
                            </thead>
                            <tbody>
                                {employeeDetails?.activity.map((item, index) => (
                                    <tr key={index}>
                                        <td>{formatDate(item.datetime)}</td>
                                        <td>{formatActivityDescription(item)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="not-found">
                            Активность не найдена
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default EmployeesPage;