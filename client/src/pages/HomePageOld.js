import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePageOld.css';
import Icon from '../components/UI/Icon/Icon';
import CircularProgress from '../components/UI/CircularProgress/CircularProgress';
import ProgressBar from '../components/UI/ProgressBar/ProgressBar';
import Metric from '../components/UI/Metric/Metric';

const HomePage = () => {
  document.title = `Академия Автократии`;
  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [birthdays, setBirthdays] = useState([]);
  const [rating, setRating] = useState([]);
  const [stats, setStats] = useState([]);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [isUserBirthday, setIsUserBirthday] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const navigate = useNavigate();

  const isLPR = user?.positions?.some(position => position?.name === 'lpr');
  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
      loadAllData();
      checkUserBirthday(parsedUser);
    }
    else{
      setLoading(false);
    }
  }, []);

  const checkUserBirthday = (userData) => {
    if (!userData?.birthday) return;
    
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentDay = today.getDate();
    
    const [birthYear, birthMonth, birthDay] = userData.birthday.split('-').map(Number);
    
    setIsUserBirthday(birthMonth === currentMonth && birthDay === currentDay);
  };

  const loadBirthdays = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/employees/employee-birthdays`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
      });
      const data = await response.json();
      if (data.success) {
        setBirthdays(data.employeeBirthdays);
      } else {
        console.error('Ошибка загрузки дней рождений:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки дней рождений:', error);
    }
  };

  const loadCourse = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/user/last-course`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
      });
      const data = await response.json();
      if (data.success) {
        setCourse(data.course);
      } else {
        console.error('Ошибка загрузки курса:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курса:', error);
    }
  };

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/user/stats`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      } else {
        console.error('Ошибка загрузки курса:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки курса:', error);
    }
  };

   const loadRating = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/employees/employee-rating`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
      });
      const data = await response.json();
      if (data.success) {
        setRating(data.rating);
      } else {
        console.error('Ошибка загрузки рейтинга:', data.message);
      }
    } catch (error) {
      console.error('Ошибка загрузки рейтинга:', error);
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadBirthdays(),
        loadCourse(),
        loadRating(),
        loadStats()
      ]);
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
    } finally {
      setLoading(false);
    }
  };

  const monthNames = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];

  const getTodaysBirthdays = () => {
    const today = new Date();
    const currentMonthNum = today.getMonth() + 1;
    const currentDay = today.getDate();
    
    return birthdays
      .filter(b => {
        if (!b.birthday) return false;
        const [year, month, day] = b.birthday.split('-').map(Number);
        
        // Проверяем, совпадает ли месяц и день с сегодняшними
        return month === currentMonthNum && day === currentDay;
      })
      .map(person => {
        // Вычисляем возраст
        const [birthYear, birthMonth, birthDay] = person.birthday.split('-').map(Number);
        let age = currentYear - birthYear;
        
        return {
          ...person,
          age
        };
      });
  };

  // Переход на страницу подписки на тг
  const handleGetAccess = () => {
    navigate('/join');
  };

  const handleCourseClick = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  // Функция для форматирования имени
  const getUserInfoName = (user) => {
    if (!user) return null;

    const name = user.name || '';
    const surname = user.surname || '';
  
    let result = '';

    // Добавляем имя и фамилию, если есть
    if (name) {
      result += name;
    }

    if (surname) {
      result += ` ${surname}`;
    }

    return result || null;
  };

  // Функция для форматирования позиций
  const getUserInfoPositions = (user) => {
    if (!user) return null;

    const positions = user.positions || [];
  
    let result = '';

    // Добавляем должности через запятую
    if (positions.length > 0) {
      // Извлекаем только названия должностей (ru_name)
      const positionNames = positions
        .map(p => p.ru_name)
        .filter(name => name && name.trim() !== '');
      
      if (positionNames.length > 0) {
        const positionsText = positionNames.join(' / ');
        
        if (result) {
          result += `, ${positionsText}`;
        } else {
          result += positionsText;
        }
      }
    }
    return result || null;
  };

  const handleEmployee = () => {
    navigate(`/employees`);
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container">
          <div className="loading">Загрузка...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="home-page">
        <div className="container-unauthorized">
          <div className="home-content">
            <div className="home-left">
                <h1 className="main-title">
                  Платформа обучения для <span className='title-highlighting'>автобизнеса</span>
                </h1>
                
                <p className="subtitle">
                  Сильная команда в СТО и магазине запчастей — это не удача. Это система обучения ваших сотрудников
                </p>
                
                <button className="button button-big button-primary-gradient" onClick={handleGetAccess}>
                  Как получить доступ?
                </button>

                <Icon className='icon-home' url={'/images/icons/play_square.svg'} />
                <Icon className='icon-home' url={'/images/icons/list_square.svg'} />
            </div>

            <div className="home-right">
              <div className="video-container">
                <div>
                  <iframe 
                    src={`https://kinescope.io/embed/4n7Jz1JY6XKUQHdCu1SFy6`}
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;"
                    allowFullScreen
                    style={{
                      position: "absolute", 
                      width: "100%", 
                      height: "100%", 
                      top: "0", 
                      left: "0",
                      borderWidth: "0px"
                    }}
                    title="Превью"
                  />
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
        <div className="home-layout">
          <div className="left-column">
            {isUserBirthday && (
              <div className='info-card happy-birthday-card'>
                <Icon url='/images/icons/cake.svg' width="90px" height="90px"/>
                <div className='happy-birthday-text'>
                  <span>Поздравляем вас с Днем рождения. Желаем вам всего наилучшего! 🎉</span>
                  <span>{new Date().getDate()} {monthNames[new Date().getMonth()]}</span>
                </div>
              </div>
            )}
            <div className="info-card user-card">
              <div className='user-card-left'>
                <div className='user-section'>
                  <Icon url='/images/icons/profile_main_yellow.svg' width="48px" height="48px"/>
                  <div className="user-details">
                    <div className="user-name">{getUserInfoName(user)}</div>
                    <div className="user-positions">{getUserInfoPositions(user)}</div>
                  </div>
                </div>
                <div className='courses-section'>
                  <div className='course-block'>
                    <span>{stats.completed_courses_count}</span>
                    <span>Пройдено курсов</span>
                  </div>
                  <div className='course-block'>
                    <span>{stats.user_courses_count}</span>
                    <span>{isLPR ? "Всего курсов" : "Назначено курсов"}</span>
                  </div>
                </div>
              </div>
              <div className='user-card-right'>
                <CircularProgress 
                  progress={stats.user_courses_count > 0 ? (stats.completed_courses_count / stats.user_courses_count * 100) : 0}
                  size={isMobile ? 100 : 130} 
                  strokeWidth={isMobile ? 15 : 20} 
                  progressColor="linear-gradient(135deg, #FEC700, #BE7C00)"
                  isGradient={true}
                  fontSize={isMobile ? '24px' : '32px'}
                />
              </div>
            </div>

            {course && (
              <div 
                key={course.id} 
                className="info-card course-card"
                onClick={() => handleCourseClick(course.id)}
              >
                <div className="course-header">
                  <img 
                    src={`${imageBaseUrl}/courses/${course.id}.png`}
                    alt={course.name}
                    className="course-image"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `${imageBaseUrl}/courses/default.png`;
                    }}
                  />
                  <div className="course-info">
                    <span className='course-name'>{course.name}</span>
                    <div className='course-description'>
                      <Metric 
                        value={course.duration} 
                        unit="hour" 
                        iconUrl='/images/icons/time_video.svg'
                      />
                      <Metric 
                        value={parseInt(course.lessons_count)} 
                        unit="lesson" 
                        iconUrl='/images/icons/video.svg'
                      />
                    </div>
                  </div>
                </div>
                  
                <div className="course-footer">
                  <ProgressBar 
                    progress={course.total_scores ? (course.earned_scores / course.total_scores * 100) : 0}
                  />
                  <button className="button button-normal button-primary-gradient">
                    <Icon url='/images/icons/play.svg' width="24px" height="24px"/>
                    Продолжить
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Правая колонка - календарь */}
          <div className="right-column">
            {getTodaysBirthdays().length > 0 && (
              <div className="info-card birthday-card">              
                <div className='birthday-card-header'>
                  <div className='birthday-header'>
                    <Icon url='/images/icons/calendar_birthday.svg' width="21px" height="21px"/>
                    <span>Дни рождения</span>
                  </div>
                  <span>{new Date().getDate()} {monthNames[new Date().getMonth()]}</span>
                </div>
                <div className='hr'></div>
                <div className="birthday-list">
                  {getTodaysBirthdays().map((person, idx) => {
                    return (
                      <div key={idx} className="birthday-item">{person.name} {person.surname}</div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="info-card rating-card">
              <div className='rating-card-header'>
                <div className='rating-header'>
                  <Icon url='/images/icons/rating.svg' width="21px" height="21px"/>
                  <span>Рейтинг сотрудников</span>
                </div>
                <span>Топ-5</span>
              </div>
              <div className='hr'></div>
              {rating && rating.length > 0 ? (
                <div className="rating-list">
                  {rating.map((person, index) => (
                    <div key={person.id} className={`rating-item`}>
                      <div className="rating-user-info">
                        <img 
                          style={{borderRadius: "50px"}} 
                          src={`${imageBaseUrl}/users/${person.id}.png`}
                          width="40px" 
                          height="40px"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `${imageBaseUrl}/users/profile_default.svg`;
                          }}
                        />
                        <div className='rating-person'>
                          <div className="rating-name">
                            {person.nickname || `${person.name} ${person.surname}`}
                          </div>
                          <div className="person-position">
                            {person.total_score}
                          </div>
                        </div>
                      </div>
                      <Icon width="36px" height="36px" url={`/images/icons/medal_${index+1}.svg`}/>
                    </div>
                  ))}
                </div>
              ) :
              (<div>
                <button className="button button-normal button-primary-gradient" onClick={handleEmployee} style={{marginTop: "20px"}}>
                  <span className="add-text">Добавить</span>
                </button>
              </div>)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;