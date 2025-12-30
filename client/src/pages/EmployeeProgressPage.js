import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './EmployeeProgressPage.css';

const EmployeeProgressPage = () => {
  document.title = `Прогресс сотрудника | Академия Автократии`;
  const navigate = useNavigate();
  const { employeeId } = useParams();
  const [employee, setEmployee] = useState(null);
  const [courses, setCourses] = useState([]);
  const [unassignedCourses, setUnassignedCourses] = useState([]);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('courses');
  const [resetLoading, setResetLoading] = useState(false);

  const userData = localStorage.getItem('user');
  const token = localStorage.getItem('token');
  if (!userData || !token){
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = "/";
  }
  if (token){
    const payload = JSON.parse(atob(token.split('.')[1]));
    const expiryDate = new Date(payload.exp * 1000);
    const currentDate = new Date();
    
    if (currentDate > expiryDate) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = "/";
    }
  }

  useEffect(() => {
    if (employeeId) {
      loadEmployeeData(employeeId);
      loadEmployeeCourses(employeeId);
      loadEmployeeActivity(employeeId);
      loadEmployeeUnassignedCourses(employeeId);
    }
  }, [employeeId]);

  const loadEmployeeData = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/${id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setEmployee(data.employee);
      } else {
        console.error('Ошибка загрузки данных сотрудника:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки данных сотрудника:', error);
    }
  };

  const formatEmployeeName = (employee) => {
    const name = employee.name || '';
    const surname = employee.surname || '';
    
    if (name && surname) {
      return `${name} ${surname.charAt(0)}.`;
    } else if (name) {
      return name;
    } else if (surname) {
      return surname;
    } else {
      return 'Не указано';
    }
  };

  const loadEmployeeCourses = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/${id}/courses-with-progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setCourses(data.courses);
      } else {
        console.error('Ошибка загрузки курсов сотрудника:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов сотрудника:', error);
    }
  };

  const loadEmployeeUnassignedCourses = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/${id}/unassigned-courses`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setUnassignedCourses(data.courses);
      } else {
        console.error('Ошибка загрузки неназначенных курсов сотрудника:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки неназначенных курсов сотрудника:', error);
    }
  };

  const loadEmployeeActivity = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/${id}/activity`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setActivity(data.activity);
      }
    } catch (error) {
      console.error('Ошибка загрузки активности:', error);
    } finally {
      setLoading(false);
    }
  };

  // Возвращаемся на страницу с сотрудниками
  const handleBack = () => {
    navigate('/employees');
  };

  const handleAssignCourse = async (course) => {
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('/api/courses/assign', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          course_ids: [course],
          user_ids_to_add: [employeeId],
          user_ids_to_remove: [],
          is_multiple: false
        })
      });

      const data = await response.json();

      if (data.success) {
        window.location.reload();
      } else {
        console.error('Ошибка обновления назначения курсов');
      }
    } catch (error) {
      console.error('Ошибка обновления назначения курсов');
    } finally {
      console.error('Ошибка обновления назначения курсов');
    }
  };

  // Сбросить прогресс
  const handleResetProgress = async () => {
    if (!window.confirm('Вы уверены, что хотите сбросить прогресс сотрудника? Это действие нельзя отменить.')) {
      return;
    }

    setResetLoading(true);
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
        // Перезагружаем данные
        loadEmployeeCourses(employeeId);
        loadEmployeeActivity(employeeId);
      } else {
        alert('Ошибка при сбросе прогресса: ' + data.message);
      }
    } catch (error) {
      console.error('Ошибка сброса прогресса:', error);
      alert('Ошибка при сбросе прогресса');
    } finally {
      setResetLoading(false);
    }
  };

  // Компонент прогресс-бара
  const ProgressBar = ({ progress, height = 10 }) => {
    return (
      <div className="progress-bar-container" style={{ height: `${height}px` }}>
        <div 
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        ></div>
      </div>
    );
  };

  // Функция для форматирования даты
  const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  
  // Сегодняшняя дата без времени
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  // Проверяем сегодня/вчера
  const isToday = date.getDate() === today.getDate() &&
                  date.getMonth() === today.getMonth() &&
                  date.getFullYear() === today.getFullYear();
  
  const isYesterday = date.getDate() === yesterday.getDate() &&
                      date.getMonth() === yesterday.getMonth() &&
                      date.getFullYear() === yesterday.getFullYear();

  // Форматируем время
  const time = date.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit'
  });

  if (isToday) {
    return `${time} Сегодня`;
  } else if (isYesterday) {
    return `${time} Вчера`;
  } else {
    // Форматируем дату
    const formattedDate = date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
    return `${time} ${formattedDate}`;
  }
};

const formatActivityDescription = (item) => {
  if (item.type === 'test_completed') {
    // Для теста
    const totalQuestions = item.total_questions;
    const score = item.score || 0;
    return `Сдан тест «${item.lesson_name}» (${score}/${totalQuestions})`;
  } else if (item.lesson_type === 1) {
    // Для видео (type = 1)
    return `Просмотрено видео «${item.lesson_name}»`;
  } else if (item.lesson_type === 2) {
    // Для файла (type = 2)
    return `Открыт файл «${item.lesson_name}»`;
  } else {
    // Для других типов уроков
    return `Пройден урок «${item.lesson_name}»`;
  }
};

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading">Загрузка данных сотрудника...</div>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="page">
        <div className="container">
          <div className="not-found">Сотрудник не найден</div>
        </div>
      </div>
    );
  }

  const employeeName = formatEmployeeName(employee);

  return (
    <div className="page">
      <div className="container">
        
        {/* Шапка страницы */}
        <div className="header-page">
          <div className="header-left">
            <button className="button button-white" onClick={handleBack}>
              Назад
            </button>
            <h1 className="h1">{employeeName} - карта прогресса</h1>
          </div>
          
          <div className="header-right">
            <button 
              className="button button-white"
              onClick={handleResetProgress}
              disabled={resetLoading}
            >
              {resetLoading ? 'Сброс...' : 'Сбросить прогресс'}
            </button>
          </div>
        </div>

        {/* Переключатель вкладок */}
        <div className="tabs-section">
          <div className="type-toggle">
            <button 
              className={`toggle-option ${activeTab === 'courses' ? 'active' : ''}`}
              onClick={() => setActiveTab('courses')}
            >
              Курсы
            </button>
            <button 
              className={`toggle-option ${activeTab === 'activity' ? 'active' : ''}`}
              onClick={() => setActiveTab('activity')}
            >
              Активность
            </button>
          </div>
        </div>

        {/* Контент вкладок */}
        <div className="tab-content">
          {activeTab === 'courses' ? (
            <div className="courses-content">
              {/* Карточки курсов */}
              <div className="courses-grid-employee">
                {courses.length > 0 ? (
                  courses.map((course) => (
                    <div key={course.id} className="card course-card">
                      <div className="course-header">
                        <h2 className="h2" style={{marginBottom: '8px'}}>{course.name}</h2>
                        <div className="course-stats">
                          <span className="lessons-count">
                            Уроков {course.completed_lessons || 0}/{course.total_lessons || 0} 
                          </span>
                          <span className="stats-separator"> · </span>
                          <span className="total-scores">
                            Баллов {course.earned_scores || 0}/{course.total_scores}
                          </span>
                        </div>
                      </div>
                      
                      <div className="course-progress-section">
                        <div className="progress-header">
                          <span className="progress-label">Прогресс: {course.percentage || 0}%</span>
                        </div>
                        <ProgressBar progress={course.percentage || 0} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="card">
                    <div className="not-found">
                      Сотруднику еще не назначены курсы
                    </div>
                  </div>
                )}
              {unassignedCourses.length > 0 && (
                unassignedCourses.map((unassignedCourse) => (
                  <div key={unassignedCourse.id} className="card unassigned-course-card">
                    <div className="course-header">
                      <h2 className="h2" style={{marginBottom: '8px'}}>{unassignedCourse.name}</h2>
                      <div className="course-stats">
                        <span className="lessons-count">{unassignedCourse.ru_name}</span>
                      </div>
                    </div>
                    <div style={{
                          display: 'flex',
                          alignItems: 'center'}}>
                      <button 
                        className="button button-primary"
                        onClick={() => handleAssignCourse(unassignedCourse.id)}
                      >
                        Назначить
                      </button>
                    </div>
                  </div>
                ))
              )}
              </div>
            </div>
          ) : (
          <div class='activity-section'>
            <div className="card">
              {/* Активность сотрудника */}
              <div className="activity-list">
                {activity.length > 0 ? (
                  activity.map((item, index) => (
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
        </div>
      </div>
    </div>
  );
};

export default EmployeeProgressPage;