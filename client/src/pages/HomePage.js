import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';

const HomePage = () => {
  document.title = `Академия Автократии`;
  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [birthdays, setBirthdays] = useState([]);
  const [rating, setRating] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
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
      loadAllData();
    }
    else{
      setLoading(false);
    }
  }, []);

  const loadBirthdays = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/employee-birthdays`, {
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
      const response = await fetch(`/api/user/last-course`, {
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

   const loadRating = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/employees/employee-rating`, {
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
        loadRating()
      ]);
    } catch (error) {
      console.error('Ошибка загрузки данных:', error);
    } finally {
      setLoading(false);
    }
  };

  // Функция для получения количества дней в месяце
  const getDaysInMonth = (month, year) => {
    return new Date(year, month + 1, 0).getDate();
  };

  // Функция для получения дня недели первого дня месяца
  const getFirstDayOfMonth = (month, year) => {
    const day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
  };

  // Функция для проверки есть ли день рождения в конкретный день
  const getBirthdaysForDay = (day) => {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return birthdays.filter(b => b.birthday && b.birthday.slice(5) === dateStr.slice(5));
  };

  // Генерация дней месяца
  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentMonth, currentYear);
    const firstDayOfMonth = getFirstDayOfMonth(currentMonth, currentYear);
    const days = [];
    
    // Пустые ячейки для дней предыдущего месяца
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="calendar-day empty"></div>);
    }
    
    // Дни текущего месяца
    for (let day = 1; day <= daysInMonth; day++) {
      const dayBirthdays = getBirthdaysForDay(day);
      const hasBirthdays = dayBirthdays.length > 0;
      
      const today = new Date();
      const isToday = day === today.getDate() && 
                    currentMonth === today.getMonth() && 
                    currentYear === today.getFullYear();
      
      const dayPosition = (firstDayOfMonth + day - 1) % 7;
    
      // Определяем где показывать тултип
      let tooltipPosition = 'bottom';
      if (dayPosition > 5) { // Если день в субботу или воскресенье
        tooltipPosition = 'left';
      } else if (dayPosition < 1) { // Если день в понедельник или вторник
        tooltipPosition = 'right';
      }
      
      days.push(
        <div 
          key={`day-${day}`} 
          className={`calendar-day ${isToday ? 'today' : ''} ${hasBirthdays ? 'has-birthday' : ''}`}
        >
          <div className="day-number">{day}</div>
          {hasBirthdays && (
            <div className="birthday-indicator">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M20 6h-2.18c.11-.31.18-.65.18-1a2.996 2.996 0 0 0-5.5-1.65l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z"/>
              </svg>
              <div className={`birthday-tooltip tooltip-${tooltipPosition}`}>
                <div className="tooltip-title">Дни рождения:</div>
                {dayBirthdays.map((person, idx) => (
                  <div key={idx} className="tooltip-person">
                    {person.name} {person.surname}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }
    
    return days;
  };

  const monthNames = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];

  // Переключение месяцев
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const getUpcomingBirthdays = () => {
    const today = new Date();
    const currentMonthNum = today.getMonth() + 1;
    const currentDay = today.getDate();
    
    return birthdays
      .filter(b => {
        if (!b.birthday) return false;
        const [year, month, day] = b.birthday.split('-').map(Number);
        
        // Ищем дни рождения в текущем месяце (начиная с сегодняшнего дня)
        // или в следующем месяце (если в текущем уже прошли)
        return (month === currentMonthNum && day >= currentDay) || 
               (month === currentMonthNum + 1);
      })
      .map(person => {
        // Вычисляем возраст
        const [birthYear, birthMonth, birthDay] = person.birthday.split('-').map(Number);
        let age = currentYear - birthYear;
        
        return {
          ...person,
          age
        };
      })
      .sort((a, b) => {
        const [aMonth, aDay] = a.birthday.split('-').slice(1).map(Number);
        const [bMonth, bDay] = b.birthday.split('-').slice(1).map(Number);
        
        if (aMonth !== bMonth) return aMonth - bMonth;
        return aDay - bDay;
      })
      .slice(0, 5);
  };

  // Переход на страницу подписки на тг
  const handleGetAccess = () => {
    navigate('/join');
  };

  const handleCourseClick = (courseId) => {
    navigate(`/course/${courseId}`);
  };

  // Функция для форматирования имени и должности
  const getUserInfoText = (user) => {
    if (!user) return null;

    const name = user.name || '';
    const surname = user.surname || '';
    const positions = user.positions || [];
  
    let result = '';

    // Добавляем имя и фамилию, если есть
    if (name) {
      result += name;
    }

    if (surname) {
      result += ` ${surname}`;
    }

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

  const LoadingSpinner = () => (
    <div className="loading-overlay">
      <div className="loading-spinner">
        <div className="loading-text">Загрузка...</div>
      </div>
    </div>
  );

  if (loading) {
    return <LoadingSpinner />;
  }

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
          <div className='header-left'><h1 className="h1">Главная</h1></div>
        </div>

        <div className="home-layout">
          {/* Левая колонка - информация пользователя и курс */}
          <div className="left-column">
            <div className="info-card">
              <div className="user-details">
                <div className="user-name">{getUserInfoText(user)}</div>
              </div>
            </div>

            {course && (
              <div 
                key={course.id} 
                className="info-card"
                onClick={() => handleCourseClick(course.id)}
              >
                <div className="course-header">
                  <h3 className="h3">{course.name}</h3>
                  <div className='course-description'>
                    <span>{course.description || "Описание отсутствует"}</span>
                  </div>
                </div>
                  
                <div className="courses-actions">
                  <button className="open-button">
                    <svg width="18" height="24" viewBox="0 0 15 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <polygon points="4,5 4,19 15,12" fill="none" strokeLinejoin="round"/>
                    </svg>
                    Продолжить
                  </button>
                </div>
              </div>
            )}

            
            <div className="info-card rating-card">
              <h3 className="h3">Рейтинг сотрудников</h3>
              {rating && rating.length > 0 ? (
                <div className="rating-list">
                  {rating.map((person, index) => (
                    <div key={person.id} className={`rating-item`}>
                      <div className="rating-position">
                        <span className="position-number">{index + 1}</span>
                      </div>
                      <div className="rating-user-info">
                        <div className="rating-name">
                          {person.nickname || `${person.name} ${person.surname}`}
                        </div>
                        <div className="rating-score">
                          {person.total_score} баллов
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) :
              (<div>
                <button className="button button-primary" onClick={handleEmployee}>
                  <svg className="add-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <circle cx="8.5" cy="7" r="4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M20 8v6M23 11h-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <span className="add-text">Добавить</span>
                </button>
              </div>)}
            </div>
          </div>

          {/* Правая колонка - календарь */}
          <div className="right-column">
            <div className="birthday-calendar-section">
              <div className="calendar-container">
                <div className="calendar-header">
                  <button className="calendar-nav-button" onClick={handlePrevMonth}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  
                  <div className="calendar-month-year">
                    {monthNames[currentMonth]} {currentYear}
                  </div>
                  
                  <button className="calendar-nav-button" onClick={handleNextMonth}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                      <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
                
                <div className="calendar-weekdays">
                  <div className="weekday">Пн</div>
                  <div className="weekday">Вт</div>
                  <div className="weekday">Ср</div>
                  <div className="weekday">Чт</div>
                  <div className="weekday">Пт</div>
                  <div className="weekday">Сб</div>
                  <div className="weekday">Вс</div>
                </div>
                
                <div className="calendar-days">
                  {renderCalendarDays()}
                </div>
              </div>
              
              {/* Список ближайших дней рождений */}
              <div className="upcoming-birthdays">
                <h3 className="upcoming-title">Ближайшие дни рождения</h3>
                {getUpcomingBirthdays().length > 0 ? (
                  <div className="birthday-list">
                    {getUpcomingBirthdays().map((person, idx) => {
                      const [year, month, day] = person.birthday.split('-').map(Number);
                      const monthName = monthNames[month - 1].slice(0, 3);
                      return (
                        <div key={idx} className="birthday-item">
                          <div className="birthday-date">
                            <span className="birthday-day">{day}</span>
                            <span className="birthday-month">{monthName}</span>
                          </div>
                          <div className="birthday-person">
                            <div className="birthday-name">{person.name} {person.surname}</div>
                            <span className="birthday-age">Исполняется {person.age}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="no-birthdays">Ближайших дней рождений нет</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;