import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/common/Layout/Layout';
import './CourseReportPage.css';

const CourseReportPage = () => {
  const navigate = useNavigate();
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [courseProgress, setCourseProgress] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    }
    
    if (courseId) {
      loadCourseData(courseId);
      loadCourseActivity(courseId);
      loadCourseProgress(courseId);
    }
  }, [courseId]);

  const loadCourseData = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/courses/${id}/with-progress`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setCourse(data.course);
        setCourseProgress(data.progress);
      } else {
        console.error('Ошибка загрузки данных курса:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки данных курса:', error);
    }
  };

  const loadCourseActivity = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/courses/${id}/activity`, {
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

  const loadCourseProgress = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/courses/${id}/progress-stats`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setCourseProgress(data.progress);
      }
    } catch (error) {
      console.error('Ошибка загрузки прогресса:', error);
    }
  };

  const handleBack = () => {
    navigate(-1); // Возврат на предыдущую страницу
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

  // Функция для форматирования описания активности
  const formatActivityDescription = (item) => {
    if (item.type === 'test_completed') {
      // Для теста
      const totalQuestions = item.total_questions || 10;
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

  if (loading) {
    return (
      <Layout>
        <div className="page">
          <div className="container">
            <div className="loading">Загрузка отчета...</div>
          </div>
        </div>
      </Layout>
    );
  }

  if (!course) {
    return (
      <Layout>
        <div className="page">
          <div className="container">
            <div className="error">Курс не найден</div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page">
        <div className="container">
          
          {/* Шапка страницы */}
          <div className="header-page">
            <div className="header-left">
              <button className="button button-white" onClick={handleBack}>
                Назад
              </button>
              <h1 className="h1">Отчет по курсу: {course.name}</h1>
            </div>
          </div>

          {/* Статистика курса */}
          <div className="course-stats-section">
            <div className="card">
              <div className="stats-header">
                <h3 className="h3">Прогресс по курсу</h3>
              </div>
              
              <div className="stats-progress">
                <div className="progress-row">
                  <span className="progress-label">Прогресс: {course.total_scores ? Math.round(courseProgress?.earned_scores * 100 / course?.total_scores) : 0}%</span>
                </div>
                <ProgressBar progress={course.total_scores ? Math.round(courseProgress?.earned_scores * 100 / course?.total_scores) : 0} />
                
                <div className="stats-details">
                  <div className="stat-item">
                    <span className="stat-label">Пройдено уроков:</span>
                    <span className="stat-value">
                      {courseProgress.completed_lessons || 0}/{course.total_lessons || 0}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Набрано баллов:</span>
                    <span className="stat-value">
                      {courseProgress.earned_scores || 0}/{course.total_scores || 0}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Дата начала:</span>
                    <span className="stat-value">
                      {courseProgress?.start_date ? formatDate(courseProgress.start_date) : 'Не начат'}
                    </span>
                  </div>
                  {courseProgress?.last_activity && (
                    <div className="stat-item">
                      <span className="stat-label">Последняя активность:</span>
                      <span className="stat-value">
                        {formatDate(courseProgress.last_activity)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Активность по курсу */}
          <div className="course-activity-section card">
            <h2 className="h2" style={{marginBottom: '20px'}}>Активность</h2>
            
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
                <div className="no-activity">
                  Активность по курсу не найдена
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default CourseReportPage;