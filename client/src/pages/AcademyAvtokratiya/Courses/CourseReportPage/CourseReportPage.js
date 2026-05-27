import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { API_BASE_URL } from '../../../../api/api';
import './CourseReportPage.css';
import Icon from '../../../../components/UI/Icon/Icon';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import CircularProgress from '../../../../components/UI/CircularProgress/CircularProgress';

const CourseReportPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [courseProgress, setCourseProgress] = useState(null);

  const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
  if (isAvtokratiyaPage)
    document.title = `Отчет по курсу | Автократия`;
  else
    document.title = `Отчет по курсу | Академия Автократии`;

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
    if (courseId) {
      loadCourseData(courseId);
      loadCourseActivity(courseId);
    }
  }, [courseId]);

  const loadCourseData = async (id) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/courses/${id}/with-progress`, {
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
      const response = await fetch(`${API_BASE_URL}/courses/${id}/activity`, {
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

  // Возврат на предыдущую страницу
  const handleBack = () => {
    if (isAvtokratiyaPage)
      navigate(`/avtokratiya/course/${courseId}`);
    else
      navigate(`/course/${courseId}`);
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
      return `Пройден тест «${item.lesson_name}» (${score}/${totalQuestions})`;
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
          <div className="loading">Загрузка отчета...</div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="page">
        <div className="container">
          <div className="not-found">Курс не найден</div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="header-page">
          <div className='back-section' onClick={handleBack}>
            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
            <span className="back-navigation__text">Назад к Описанию курса</span>
          </div>
          <div className='header-top'>
            <div className="header-left">
              <Icon url='/images/icons/suitcase.svg' width="48px" height="48px"/>
              <h1 className="h1">{`Отчет по курсу: ${course.name}`}</h1>
            </div>
          </div>
        </div>

        <div className='course-progress-stats-section'>
          <div className='course-progress-section'>
            <span className='course-progress-title'>Прогресс по курсу</span>
            <div className='course-progress-percent'>
              <CircularProgress 
                progress={course.total_scores ? Math.round(courseProgress?.earned_scores * 100 / course?.total_scores) : 0}
                size={130}
                strokeWidth={16} 
                progressColor="white"
                backgroundColor="#f2cf66"
                centerColor="transparent"
                textColor = 'white'
                fontSize = {32}
              />
            </div>
          </div>

          <div className='course-stats-section'>
            <div className='stats-details'>
              <CircularProgress 
                progress={(courseProgress.completed_lessons || 0) / (course.total_lessons) * 100}
                size={60}
                strokeWidth={6} 
                progressColor="linear-gradient(135deg, #FEC700, #BE7C00)"
                isGradient={true}
                fontSize={16}
                centerImage = {'/images/icons/book_gray.svg'}
                imageSize = {20}
                imageAlt = 'книга'
                showPercentage = {false}
              />
              <div className='stats-info'>
                <span className='stats-title'>Пройдено уроков</span>
                <div className='stats-indicators'>
                  <span>{courseProgress.completed_lessons || 0}</span>/{course.total_lessons || 0}
                </div>
              </div>
            </div>
            <div className='stats-details'>
              <CircularProgress 
                progress={(courseProgress.earned_scores || 0) / (course.total_scores) * 100}
                size={60}
                strokeWidth={6} 
                progressColor="linear-gradient(135deg, #FEC700, #BE7C00)"
                isGradient={true}
                fontSize={16}
                centerImage = {'/images/icons/cup_gray.svg'}
                imageSize = {20}
                imageAlt = 'кубок'
                showPercentage = {false}
              />
              <div className='stats-info'>
                <span className='stats-title'>Набрано баллов</span>
                <div className='stats-indicators'>
                  <span>{courseProgress.earned_scores || 0}</span>/{course.total_scores || 0}
                </div>
              </div>
            </div>
            <div className='stats-details'>
              <Icon url='/images/icons/calendar_circle.svg' width={60} height={60} />
              <div className='stats-info'>
                <span className='stats-title'>Дата начала</span>
                <div className='stats-datetime'>
                  {courseProgress?.start_date ? formatDate(courseProgress.start_date) : 'Не начат'}
                </div>
              </div>
            </div>
            <div className='stats-details'>
              <Icon url='/images/icons/time_circle.svg' width={60} height={60} />
              <div className='stats-info'>
                <span className='stats-title'>Последняя активность</span>
                <div className='stats-datetime'>
                  {courseProgress?.last_activity ? formatDate(courseProgress.last_activity) : 'Не найдена'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="course-activity-section">
          <span className='course-activity-title'>
            <Icon url='/images/icons/activity.svg' width={24} height={24}/> Активность
          </span>

          {activity.length > 0 ? ( 
            <table className='course-activity-table'>
              <thead>
                <tr>
                  <th>Дата и время</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((item, index) => (
                  <tr key={index}>
                    <td>{formatDate(item.datetime)}</td>
                    <td>{formatActivityDescription(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="not-found">
              Активность по курсу не найдена
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseReportPage;