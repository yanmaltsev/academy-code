import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';

const HomePage = () => {
  document.title = `Академия Автократии`;
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      const token = localStorage.getItem('token');
      if (!token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
      }
      else {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
      }
      setUser(parsedUser);
      loadCourses();
    } else {
      setLoading(false);
    }
  }, []);

  // Загрузка курсов
  const loadCourses = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/courses', {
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
        console.error('Ошибка загрузки курсов:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курсов:', error);
    } finally {
      setLoading(false);
    }
  };

  // Переход на страницу подписки на тг
  const handleGetAccess = () => {
    navigate('/join');
  };

  // Переход на страницу с сотрудниками
  const handleEmployees = () => {
    navigate('/employees');
  };

  // Переход на страницу с курсами
  const handleCourseTypeClick = (positionId) => {
    navigate(`/courses/${positionId}`);
  };

  if (!user) {
    return (
      <div className="home-page">
        <div className="container">
          <div className="home-content">
            <div className="home-left">
                <h1 className="main-title">
                  Платформа обучения для автобизнеса
                </h1>
                
                <p className="subtitle">
                  Курсы, тесты и полезные материалы для всех сотрудников автосервисов и магазинов запчастей. Доступ по подписке в клуб «Автократия»
                </p>
                
                <button className="button button-white" onClick={handleGetAccess}>
                    <svg className="shield-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="button-text">Как получить доступ</span>
                </button>

                <div className="features-list">
                    <div className="feature-item">
                        <div className="check-circle">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        </div>
                        <span className="feature-text">Контроль прогресса команды</span>
                    </div>
                
                    <div className="feature-item">
                        <div className="check-circle">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        </div>
                        <span className="feature-text">Баллы и сертификаты</span>
                    </div>
                
                    <div className="feature-item">
                        <div className="check-circle">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        </div>
                        <span className="feature-text">Видео + файлы + тесты</span>
                    </div>
                </div>
            </div>

            <div className="home-right">
                <div className="course-preview">
                    <div className="preview-header">
                        <svg className="video-icon" width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 8l6 4-6 4V8z" fill="currentColor"/>
                        <line x1="14" y1="12" x2="14" y2="12" stroke="currentColor" strokeWidth="2"/>
                        </svg>
                        <span className="preview-title">Превью курса</span>
                    </div>
                    <div className="video-container">
                      <div>
                        <iframe
                          src="https://player.vimeo.com/video/1144901535?badge=0&autopause=0&player_id=0&app_id=58479"
                          allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                          referrerPolicy="strict-origin-when-cross-origin"
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            border: '1px solid white'
                          }}
                          title="Как жить с НДС в 2026 году?"
                          allowFullScreen
                          className="video"
                        ></iframe>
                      </div>
                    </div>
                </div>
            </div>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="page">
      <div className="container">
        <div className="header-page">
          <div className='header-left'><h1 className="h1">Обучение по должностям</h1></div>
          <div className='header-right'>
            {user?.positions?.some(position => position?.name === 'lpr') && (
              <button className="button button-white" onClick={handleEmployees}>
                <svg className="button-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                <span className="button-text">Сотрудники</span>
              </button>
            )}
          </div>
        </div>

        {/* Блоки с курсами */}
        {loading ? (
          <div className="loading">Загрузка курсов...</div>
        ) : (
          <div className="courses-types-grid">
            {courses.map((courseType) => (
              <div key={courseType.id} className="card" onClick={() => handleCourseTypeClick(courseType.id)}>
                <h2 className="h2">{courseType.ru_name}</h2>
                <p className="course-type-description">
                  {courseType.description_courses || 'Описание отсутствует'}
                </p>
                <div className="course-count">
                  Курсов: {courseType.courses_count}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;