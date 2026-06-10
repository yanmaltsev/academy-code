import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './HomePage.css';
import './HomePage_adaptive.css';
import { API_BASE_URL } from '../api/api';
import Icon from '../components/UI/Icon/Icon';
import CircularProgress from '../components/UI/CircularProgress/CircularProgress';
import ProgressBar from '../components/UI/ProgressBar/ProgressBar';
import Metric from '../components/UI/Metric/Metric';
import RegisterModal from '../components/Modal/AcademyAvtokratiya/RegisterModal/RegisterModal';
import AuthModal from '../components/Modal/AcademyAvtokratiya/AuthModal/AuthModal';
import ForgotPasswordModal from '../components/Modal/AcademyAvtokratiya/ForgotPasswordModal/ForgotPasswordModal';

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
    const [isReviewsMobile, setIsReviewsMobile] = useState(window.innerWidth < 992);
    const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
    const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
    const [isForgotPasswordModalOpen, setIsForgotPasswordModalOpen] = useState(false);
    const [avatarVersion, setAvatarVersion] = useState(Date.now());
    const navigate = useNavigate();

    const isLPR = user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'expert');
    const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

    const expertsScrollRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [openItems, setOpenItems] = useState([]);
    const imageVersion = '9';

    const updateExpertsScrollState = useCallback(() => {
      const el = expertsScrollRef.current;
      if (!el) return;
      const { scrollLeft, scrollWidth, clientWidth } = el;
      const maxScroll = scrollWidth - clientWidth;
      const edge = 2;
      setCanScrollLeft(scrollLeft > edge);
      setCanScrollRight(maxScroll > edge && scrollLeft < maxScroll - edge);
    }, []);

    useLayoutEffect(() => {
        const el = expertsScrollRef.current;
        if (!el) return undefined;

        const track = el.querySelector('.slider-track');
        const trackImages = track ? Array.from(track.querySelectorAll('img')) : [];

        updateExpertsScrollState();
        el.addEventListener('scroll', updateExpertsScrollState, { passive: true });
        window.addEventListener('resize', updateExpertsScrollState);

        const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateExpertsScrollState) : null;
        ro?.observe(el);
        if (track) ro?.observe(track);
        trackImages.forEach((img) => {
            if (!img.complete) {
                img.addEventListener('load', updateExpertsScrollState);
                img.addEventListener('error', updateExpertsScrollState);
            }
        });

        return () => {
            el.removeEventListener('scroll', updateExpertsScrollState);
            window.removeEventListener('resize', updateExpertsScrollState);
            trackImages.forEach((img) => {
                img.removeEventListener('load', updateExpertsScrollState);
                img.removeEventListener('error', updateExpertsScrollState);
            });
            ro?.disconnect();
        };
    }, [updateExpertsScrollState, loading, user]);

    const scrollExperts = (direction) => {
        const el = expertsScrollRef.current;
        if (!el) return;
        const step = Math.max(200, Math.round(el.clientWidth * 0.35));
        el.scrollBy({ left: direction === 'next' ? step : -step, behavior: 'smooth' });
    };

    useEffect(() => {
      const handleResize = () => {
        setIsMobile(window.innerWidth <= 768);
        setIsReviewsMobile(window.innerWidth < 991);
      };

      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
      const initAuth = async () => {
        setLoading(true);
        
        const userData = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        
        // Проверяем валидность токена
        if (!token || !userData) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setLoading(false);
          return;
        }
        
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          const expiryDate = new Date(payload.exp * 1000);
          const currentDate = new Date();
          
          if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setLoading(false);
            return;
          }
        } catch (error) {
          console.error('Ошибка проверки токена:', error);
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setLoading(false);
          return;
        }
        
        await loadUserProfile();
        await loadAllData();
        setLoading(false);
      };
      
      initAuth();
    }, []);

    const loadUserProfile = async () => {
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
          setUser(data.user);
          checkUserBirthday(data.user);
          setAvatarVersion(Date.now());
          return data.user;
        }
        return null;
      } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        return null;
      }
    };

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
        const response = await fetch(`${API_BASE_URL}/employees/employee-birthdays`, {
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
        const response = await fetch(`${API_BASE_URL}/user/last-course`, {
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
        const response = await fetch(`${API_BASE_URL}/user/stats`, {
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
        const response = await fetch(`${API_BASE_URL}/employees/employee-rating`, {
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
      try {
        await Promise.all([
          loadBirthdays(),
          loadCourse(),
          loadRating(),
          loadStats()
        ]);
      } catch (error) {
        console.error('Ошибка загрузки данных:', error);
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
          
          return month === currentMonthNum && day === currentDay;
        })
        .map(person => {
          const [birthYear, birthMonth, birthDay] = person.birthday.split('-').map(Number);
          let age = currentYear - birthYear;
          
          return {
            ...person,
            age
          };
        });
    };

    const handleCourseClick = (courseId) => {
      navigate(`/course/${courseId}`);
    };

    const getUserInfoName = (user) => {
      if (!user) return null;

      const name = user.name || '';
      const surname = user.surname || '';
    
      let result = '';

      if (name) {
        result += name;
      }

      if (surname) {
        result += ` ${surname}`;
      }

      return result || null;
    };

    const getUserInfoPositions = (user) => {
      if (!user) return null;

      const positions = user.positions || [];
    
      let result = '';

      if (positions.length > 0) {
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

    const openAuthModal = () => {
      setIsAuthModalOpen(true);
    };

    const closeAuthModal = () => {
      setIsAuthModalOpen(false);
    };

    const openRegisterModal = () => {
      setIsRegisterModalOpen(true);
    };

    const closeRegisterModal = () => {
      setIsRegisterModalOpen(false);
    };

    const openForgotPasswordModal = () => {
      setIsForgotPasswordModalOpen(true);
    };

    const closeForgotPasswordModal = () => {
      setIsForgotPasswordModalOpen(false);
    };

    const handleSwitchToRegister = () => {
      closeAuthModal();
      openRegisterModal();
    };

    const handleSwitchToAuth = () => {
      closeRegisterModal();
      openAuthModal();
    };

    const handleSwitchToForgotPassword = () => {
      closeAuthModal();
      openForgotPasswordModal();
    };

    const handleSwitchToAuthFromForgot = () => {
      closeForgotPasswordModal();
      openAuthModal();
    };

    // Логика для блока отзывов
    const reviews = [
        (
            <>
                <img className='stars' src={`/images/homePage/block8/stars.svg?v=${imageVersion}`} />
                <img className='marks' src={`/images/homePage/block8/marks.svg?v=${imageVersion}`} />
                <p className='review-text'>
                    Нет ни одной причины не вступить.<br />
                    Работаем уже чуть более 10 лет, но даже нам ооочень полезно! Такого количества полезных материалов (полезных именно с точки зрения практического применения) нет в нашей теме нигде. Да, каталоги с дисконтом отбивают половину стоимости подписки сходу! Супернизкий ценник за уникальную нишевую информацию, комьюнити, современную/свежую информацию.
                </p>
                <div className='review-man'>
                    <img src={`/images/homePage/block8/anton.png?v=${imageVersion}`} />
                    <div>
                        <p className='review-name'>Антон</p>
                        {/* <p className='review-descr'>Владелец автосалона “Тачки”</p> */}
                    </div>
                </div>
            </>
        ),
        (
            <>
                <img className='stars' src={`/images/homePage/block8/stars.svg?v=${imageVersion}`} />
                <img className='marks' src={`/images/homePage/block8/marks.svg?v=${imageVersion}`} />
                <p className='review-text'>
                    Костя привет еще раз 🤝<br />
                    Хотел бы поблагодарить за твою помощь<br />
                    и за те знания которые нам даешь 👍<br />
                    Реально круто<br />
                    Рад что нашел вашу команду
                </p>
                <div className='review-man'>
                    <img src={`/images/homePage/block8/artem.png?v=${imageVersion}`} />
                    <div>
                        <p className='review-name'>Артем</p>
                    </div>
                </div>
            </>
        ),
        (
            <>
                <img className='stars' src={`/images/homePage/block8/stars.svg?v=${imageVersion}`} />
                <img className='marks' src={`/images/homePage/block8/marks.svg?v=${imageVersion}`} />
                <p className='review-text'>
                    Выпуски про масла обладают настолько бесценной инормацией инсайдерской,<br />
                    которая по полезности перекрывает платежи за автократию за все месяцы в общей сложности 🔥🔥🔥 то что я узнал в этом выпуске лично для меня имеет безграничную ценность.<br />
                    Рад что нашел вашу команду
                </p>
                <div className='review-man'>
                    <img src={`/images/homePage/block8/aleksandr.png?v=${imageVersion}`} />
                    <div>
                        <p className='review-name'>Александр</p>
                    </div>
                </div>
            </>
        ),
        (
            <>
                <img className='stars' src={`/images/homePage/block8/stars.svg?v=${imageVersion}`} />
                <img className='marks' src={`/images/homePage/block8/marks.svg?v=${imageVersion}`} />
                <p className='review-text'>
                    Отличная работа! Мега Крутой проект 💪<br />
                    Мега классное сообщество единомышленников 🔥
                </p>
                <div className='review-man'>
                    <img src={`/images/homePage/block8/irina.png?v=${imageVersion}`} />
                    <div>
                        <p className='review-name'>Ирина</p>
                    </div>
                </div>
            </>
        ),
    ];
    const REVIEWS_PER_PAGE = isReviewsMobile ? 1 : 2;
    const reviewsPageCount = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE));
    const [reviewsPage, setReviewsPage] = useState(0);

    const goToReviewsPage = (nextPage) => {
        const normalized = ((nextPage % reviewsPageCount) + reviewsPageCount) % reviewsPageCount;
        setReviewsPage(normalized);
    };
    const goPrevReviewsPage = () => goToReviewsPage(reviewsPage - 1);
    const goNextReviewsPage = () => goToReviewsPage(reviewsPage + 1);
    // ------------------------------------------------------------
    // Состояние для гармошки с вопросами
    const toggleItem = useCallback((index) => {
        setOpenItems(prev => 
            prev.includes(index) 
                ? prev.filter(i => i !== index) 
                : [...prev, index]
        );
    }, []);
    // ------------------------------------------------------------

    if (loading) {
      return (
        <div className="page">
          <div className="container">
            <div className="loading">Загрузка...</div>
          </div>
        </div>
      );
    }

    if (user) {
      return (
        <div className="page">
          <div className="container">
            {(user.email_confirmation && isLPR) &&
              <img 
                className='tg-banner-img' 
                src={isMobile ? `${imageBaseUrl}/banners/1_mobile.png?v=${imageVersion}` : `${imageBaseUrl}/banners/1.png?v=${imageVersion}`}
                onClick={() => {
                  const needSync = (user.tg === null || user.tg === undefined || user.tg === '') && !user.unlimited;
                  const url = needSync 
                    ? `https://t.me/avtokratiya_club_bot?start=sync_platform_${user.id}`
                    : 'https://t.me/avtokratiya_club_bot';
                  window.open(url);
                }}
              />
            }
            <div className="home-layout">
              <div className="left-column">
                {!user?.email_confirmation && (
                  <div className='info-card'>
                    <div className='warning-message' style={{borderRadius: '20px'}}>
                      <span>Пожалуйста, подтвердите регистрацию.
                      <br></br><br></br>На почту <b>{user?.login}</b> отправлено письмо для подтверждения.
                      Без подтверждения регистрации доступ к функциям платформы недоступен.
                      <br></br><br></br>После подтверждения обновите страницу.</span>
                    </div>
                  </div>
                )}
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
                      <img 
                        style={{borderRadius: "50px"}} 
                        src={`${imageBaseUrl}/users/${user.id}.png?v=${avatarVersion}`}
                        width="48px" 
                        height="48px"
                        onError={(e) => {
                          e.target.src = '/images/icons/profile_main_yellow.svg';
                        }}
                      />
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

                {course && user?.email_confirmation && (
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

              <div className="right-column">
                {getTodaysBirthdays().length > 0 && user?.email_confirmation && (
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
                  {(rating && rating.length > 0 && user?.email_confirmation) ? (
                    <div className="rating-list">
                      {rating.map((person, index) => (
                        <div key={person.id} className={`rating-item`} onClick={() => navigate(`/employees/${person.id}`)}>
                          <div className="rating-user-info">
                            <img 
                              style={{borderRadius: "50px"}} 
                              src={`${imageBaseUrl}/users/${person.id}.png?v=${avatarVersion}`}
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
                    <button className="button button-normal button-primary-gradient" disabled={!user?.email_confirmation} onClick={handleEmployee} style={{marginTop: "20px"}}>
                      <span className="add-text">Добавить</span>
                    </button>
                  </div>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
        <>
        <section id='block1'>
            <div className='container-landing'>
                <div className="white-gradient"></div>

                <div className='content'>    
                    <img className='cars-image' src={`/images/homePage/block1/cars.png?v=${imageVersion}`} />
                    <div className='dark-gradient'></div>
                    <img className='right-bottom-img yellow-gradient' src={`/images/homePage/block1/yellow_gradient.png?v=${imageVersion}`} />
                    {/* <img className='right-bottom-img' src={`/images/homePage/block1/kostya.png?v=${imageVersion}`} />   */}

                    <div className='introduction'>
                        <h1>Как владельцу <span className='business'>автобизнеса</span> выстроить системный и масштабируемый бизнес?</h1>
                        <p>для увеличения чистой прибыли и выхода из операционки</p>
                        <div className='intro-button-section'>
                            <button className="button button-normal button-start"><span className="button-text" onClick={openRegisterModal}>
                              Начать бесплатно
                              <img className='telegram-icon' src={`/images/homePage/block1/tg.svg?v=${imageVersion}`} />
                            </span></button>
                            <div className='flex'>
                                <img className='video-icon' src={`/images/homePage/block1/vid.svg?v=${imageVersion}`} />
                                <p className='get-access'>Получите доступ к первым<br />урокам всех курсов</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className='bottom'>
                    <div className='grey-block'>
                        <h2>50+ курсов</h2>
                        <p>Готовые системы по продажам, маркетингу, управлению, финансам <br className='middle-none' />и масштабированию</p>
                        <img src={`/images/homePage/block1/1.png?v=${imageVersion}`} />  
                    </div>
                    <div className='grey-block'>
                        <h2>Обучение сотрудников</h2>
                        <p>Курсы для мастеров, продавцов и механиков с тестами и вовлечением</p>
                        <img src={`/images/homePage/block1/2.png?v=${imageVersion}`} />  
                    </div>
                    <div className='grey-block'>
                        <h2>Мастер-классы и эфиры</h2>
                        <p>Разборы реальных ситуаций: налоги, маркировка, <br className='middle-none' />реклама, возвраты</p>
                        <img src={`/images/homePage/block1/3.png?v=${imageVersion}`} />  
                    </div>
                    <div className='grey-block'>
                        <h2>Закрытое сообщество</h2>
                        <p>Чат со 100+ предпринимателями <br className='middle-none' />из разных городов</p>
                        <img src={`/images/homePage/block1/4.png?v=${imageVersion}`} />  
                    </div>
                </div>
            </div>
        </section>

        <section id='block2' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className='block2-intro'>
                    <h2>При управлении автобизнесом возникают сотни вопросов, каждый из которых критически важен</h2>
                </div>

                <div className='info-line'>
                    <div className='info-card-33'>
                        Как наладить учет, чтобы видеть реальную прибыль, а не просто кассу?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                    <div className='info-card-33'>
                        Что делать, если налоговая доначислила миллион, а вы даже не знали, что отчетность не сдана?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                    <div className='info-card-33'>
                        Как мотивировать мастеров-приемщиков продавать допуслуги, а не просто принимать заказы?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                </div>
                <div className='info-line'>
                    <div className='info-card-50'>
                        Где искать нормальных механиков и продавцов и как понять, что они не уйдут через месяц?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                    <div className='info-card-50'>
                        Как работать с поставщиками, чтобы не попасть на контрафакт и не потерять деньги?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                </div>
                <div className='info-line'>
                    <div className='info-card-33'>
                        Стоит ли выходить на маркетплейсы или это не для автозапчастей?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                    <div className='info-card-33'>
                        Как контролировать склад, чтобы деньги не лежали мертвым грузом?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                    <div className='info-card-33'>
                        Когда пора нанимать управляющего и как не ошибиться с выбором?
                        <img className='right-bottom-img' src={`/images/homePage/block2/question.svg?v=${imageVersion}`} />
                    </div>
                </div>
            </div>
        </section>

        <section id='block3' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className="yellow-gradient mobile-white-gradient"></div>

                <div className='yellow-info'>
                    <h2>
                        И это — только вопросы про деньги и людей. А ведь надо еще выбрать правильную стратегию развития, разобраться в юридических тонкостях, выстроить систему безопасности и при этом не выгореть самому
                    </h2>
                    <p>В каждом пункте — сотни критических деталей</p>
                </div>

                <div className='quad-flex'>
                    <div className='question-card'>
                        <h2>Как выбрать стратегию развития?</h2>
                        <p>
                            Открывать вторую точку или углубляться в текущую? Идти в маркетплейсы или развивать офлайн? Переходить на НДС или нет? 
                            <br className='middle-none' /> Цена ошибки — год убытков
                        </p>
                        <img className='right-bottom-img' src={`/images/homePage/block3/watch.png?v=${imageVersion}`} />
                    </div>
                    <div className='question-card'>
                        <h2>Как выстроить учет и контроль?</h2>
                        <p>
                            Чтобы видеть реальную маржинальность, не терять деньги на возвратах и понимать, кто из сотрудников работает эффективно, а кто просто имитирует бурную деятельность.
                        </p>
                        <img className='right-bottom-img' src={`/images/homePage/block3/calc.png?v=${imageVersion}`} />
                    </div>
                    <div className='question-card'>
                        <h2>Как работать с людьми?</h2>
                        <p>
                            Нанимать звезд или растить своих? 
                            <br className='middle-none' /> Как мотивировать команду, чтобы не переплачивать, но и не демотивировать? Как передавать полномочия и не бояться, что бизнес развалится?
                        </p>
                        <img className='right-bottom-img' src={`/images/homePage/block3/people.png?v=${imageVersion}`} />
                    </div>
                    <div className='question-card'>
                        <h2>Как защитить себя и бизнес?</h2>
                        <p>
                            Проверка контрагентов, договоры с клиентами, претензионная работа, налоговые риски. Чтобы одна ошибка не обнулила годы работы
                        </p>
                        <img className='right-bottom-img' src={`/images/homePage/block3/shield.png?v=${imageVersion}`} />
                    </div>
                </div>

                <h2 className='block3-middle-title'>В Автократии есть ответы на ВСЕ ваши вопросы</h2>
                <p className='block3-middle-subtitle'>Мы объединили в одной подписке все, что нужно для системного роста</p>

                <div className='rectangle-flex'>
                    <div className='answer-card'>
                        <h2>Целые образовательные курсы</h2>
                        <p>
                            Составлены из коротких 10-15 минутных уроков. Каждый курс — пошаговая инструкция, которая закрывает ключевую зону бизнеса: от роста прибыли до системного масштабирования
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/1.svg?v=${imageVersion}`} />
                    </div>
                    <div className='answer-card'>
                        <h2>Платформа для обучения сотрудников</h2>
                        <p>
                            Добавляйте до 10 человек и прокачивайте команду без отрыва от работы. Готовые программы для мастеров-приемщиков, механиков и продавцов с тестами, геймификацией и отслеживанием прогресса
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/2.svg?v=${imageVersion}`} />
                    </div>
                    <div className='answer-card'>
                        <h2>Готовые документы</h2>
                        <p>
                            Договоры, акты, чек-листы для приемки, диагностики, уборки, регламенты для сотрудников, калькуляторы маржи и зарплат. Экономьте часы на составлении бумаг и поиске шаблонов
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/3.svg?v=${imageVersion}`} />
                    </div>
                    <div className='answer-card'>
                        <h2>Живые эфиры и <br className='mobile-show' /> разборы</h2>
                        <p>
                            Еженедельные эфиры с экспертами и разборы бизнесов участников. Все записи остаются в архиве. Первыми узнавайте о ключевых изменениях и трендах рынка
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/4.svg?v=${imageVersion}`} />
                    </div>
                    <div className='answer-card'>
                        <h2>Закрытое сообщество</h2>
                        <p>
                            Быстрые ответы на любые вопросы, помощь экспертов и коллег, разборы сложных ситуаций с клиентами и поставщиками, поиск партнеров и проверенных поставщиков
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/5.svg?v=${imageVersion}`} />
                    </div>
                    <div className='answer-card'>
                        <h2>Партнерские бонусы</h2>
                        <p>
                            Скидки на каталоги по подбору автозапчастей, доступ к сервису ИИ‑проценки с кэшбэком, промокоды и спецпредложения от проверенных партнеров. Часть подписки окупается за счет этих бонусов
                        </p>
                        <img className='right-top-img' src={`/images/homePage/block3/6.svg?v=${imageVersion}`} />
                    </div>
                </div>
            </div>
        </section>

        <section id='block4'>
            <div className='container-landing'>
                <div className='block4-intro'>
                    <h2>3 автосервиса, 20 магазинов, 18 лет в нише — вот наша экспертиза. И мы делимся ею с вами</h2>
                    <p>Советы и экспертиза профессионалов, которые уже помогли сотням предпринимателей</p>
                </div>

                <div className='gray-info-block'>
                    <div className='left'>
                        <img src={`/images/homePage/block4/kostya.png?v=${imageVersion}`} />
                    </div>
                    <div className='right'>
                        <div className='gray-ceo'>Основатель «Автократии»</div>
                        <h2>Константин Волков</h2>
                        <ul>
                            <li>Предприниматель с 18‑летним стажем в автобизнесе</li>
                            <li>Создатель сети автосервисов GRAFIT и сети магазинов автозапчастей</li>
                            <li>Основатель маркетингового агентства STEK, которое работает исключительно с автобизнесом</li>
                            <li><strong>Владелец блога №1 про автозапчасти volkov_auto:</strong></li>
                        </ul>

                        <div className='social-media'>
                            <a href='https://www.instagram.com/volkov_auto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/insta.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>Instagram*</strong>
                                    <p>265 000+ подписчиков</p>
                                    {/* <i>* Признана экстремистской организацией и запрещена на территории РФ</i> */}
                                </div>
                            </a>

                            <a href='https://youtube.com/@volkov_auto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/ut.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>YouTube</strong>
                                    <p>150 000+ подписчиков</p>
                                </div>
                            </a>

                            <a href='https://www.tiktok.com/@volkov.auto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/tt.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>TikTok</strong>
                                    <p>70 000+ подписчиков</p>
                                </div>
                            </a>

                            <a href='https://t.me/volkov_auto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/tg.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>Telegram</strong>
                                    <p>8 000+ подписчиков</p>
                                </div>
                            </a>

                            <a href='https://dzen.ru/volkov_auto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/dzen.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>Дзен</strong>
                                    <p>5 000+ подписчиков</p>
                                </div>
                            </a>

                            <a href='https://vk.com/volkovauto' target='_blank' rel='nofollow' className='social-media-card'>
                                <img src={`/images/homePage/block4/vk.png?v=${imageVersion}`} />
                                <div className='social-media-name'>
                                    <strong>VK</strong>
                                    <p>3 000+ подписчиков</p>
                                </div>
                            </a>

                            <i className='instagram'>* Instagram признана экстремистской организацией и запрещена на территории РФ</i>
                        </div>
                    </div>
                </div>

                <div className='slider-experts-wrap'>
                    {canScrollLeft && (
                        <button type='button' className='slider-experts-arrow slider-experts-arrow--left' onClick={() => scrollExperts('prev')}>
                          <img src={`/images/homePage/block4/arrow.svg?v=${imageVersion}`} />
                        </button>
                    )}
                    {canScrollRight && (
                        <button type='button' className='slider-experts-arrow slider-experts-arrow--right' onClick={() => scrollExperts('next')}>
                          <img src={`/images/homePage/block4/arrow.svg?v=${imageVersion}`} />
                        </button>
                    )}
                    <div className='slider-experts' ref={expertsScrollRef}>
                    <div className='slider-track'>
                        <div className='image-wrap'>
                            <img src={`/images/homePage/block4/expert4.png?v=${imageVersion}`} />
                            <div className='expert-card'>
                                <div className='gray-expert'>Технический эксперт</div>
                                <p className='expert-name'>Владимир Карпов</p>
                                <p className='expert-text'>Инструктор отдела сервиса и сертифицированный руководитель сервиса Mercedes-Benz</p>
                                <p className='expert-text'>Доцент кафедры «Автомобильное хозяйство» ПНИПУ: академическая база + прикладная методика</p>
                            </div>
                        </div>
                        <div className='image-wrap'>
                            <img src={`/images/homePage/block4/expert5.png?v=${imageVersion}`} />
                            <div className='expert-card'>
                                <div className='gray-expert'>Маркетолог</div>
                                <p className='expert-name'>Ренат Сайфетдинов</p>
                                <p className='expert-text'>Специалист по сервису «Яндекс.Директ». 18 лет в автобизнесе</p>
                                <p className='expert-text'>Продвигал бренды Porsche, Maserati, Chery и Toyota</p>
                                <p className='expert-text'>Резидент «Сколково»</p>
                            </div>
                        </div>
                        <div className='image-wrap'>
                            <img src={`/images/homePage/block4/expert1.png?v=${imageVersion}`} />
                            <div className='expert-card'>
                                <div className='gray-expert'>Бухгалтер</div>
                                <p className='expert-name'>Наталья Гришина</p>
                                <p className='expert-text'>Финансист, налоговый консультант и бухгалтер</p>
                                <p className='expert-text'>Владелец бухгалтерского агентства «Анальгин-финанс»</p>
                                <p className='expert-text'>Бронзовый призер чемпионата Европы по гребле 2025 года</p>
                            </div>
                        </div>
                        <div className='image-wrap'>
                            <img src={`/images/homePage/block4/expert2.png?v=${imageVersion}`} />
                            <div className='expert-card'>
                                <div className='gray-expert'>Директор по развитию</div>
                                <p className='expert-name'>Грикор Мнацаканян</p>
                                <p className='expert-text'>СЕО маркетингового агентства STEK</p>
                                <p className='expert-text'>Заместитель генерального директора дочерней организации в Группе Компаний «Ташир»</p>
                                <p className='expert-text'>Развивал новое направление франшизной сети «Чио Чио» из 800 точек</p>
                            </div>
                        </div>
                        <div className='image-wrap'>
                            <img src={`/images/homePage/block4/expert3.png?v=${imageVersion}`} />
                            <div className='expert-card'>
                                <div className='gray-expert'>Маркетолог</div>
                                <p className='expert-name'>Дарья Сигбатулина</p>
                                <p className='expert-text'>Специалист по геосервисам «Яндекс.Карты» и «2ГИС»</p>
                                <p className='expert-text'>Владелец маркетингового агентства «ТОПТРИ»</p>
                            </div>
                        </div>
                      </div>
                    </div>
                </div>

            </div>
        </section>

        <section id='block5' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className='block5-intro'>
                    <h2>100+ полезных контактов<br />для нетворкинга и партнерств</h2>
                    <p>Закрытый Telegram-чат Автократии — это дополнительный инструмент,<br className='mobile-none' /> который помогает быстрее решать рабочие вопросы</p>
                </div>

                <div className='opportunities-block'>
                    <div className='left'>
                        <p>Здесь можно:</p>
                        <div className='opportunity'>
                            <img src={`/images/homePage/block5/check.svg?v=${imageVersion}`} />
                            <div className='opportunity-descr'>
                                <h2>Спросить совет</h2>
                                <p>Столкнулись с нестандартной ситуацией? Напишите в чат — возможно, кто-то уже сталкивался и подскажет решение</p>
                            </div>
                        </div>
                        <div className='opportunity'>
                            <img src={`/images/homePage/block5/check.svg?v=${imageVersion}`} />
                            <div className='opportunity-descr'>
                                <h2>Найти поставщика или подрядчика</h2>
                                <p>В чате есть участники из разных регионов, у которых есть проверенные контакты</p>
                            </div>
                        </div>
                        <div className='opportunity'>
                            <img src={`/images/homePage/block5/check.svg?v=${imageVersion}`} />
                            <div className='opportunity-descr'>
                                <h2>Увидеть, как решают проблемы другие</h2>
                                <p>Иногда достаточно почитать обсуждения, чтобы понять, что ваша проблема не уникальна и имеет готовое решение</p>
                            </div>
                        </div>
                        <div className='opportunity'>
                            <img src={`/images/homePage/block5/check.svg?v=${imageVersion}`} />
                            <div className='opportunity-descr'>
                                <h2>Получить помощь экспертов</h2>
                                <p>Они включаются к обсуждению, если тема действительно важная и требует экспертного взгляда</p>
                            </div>
                        </div>
                    </div>
                    <div className='right'>
                        <img src={`/images/homePage/block5/фон.svg?v=${imageVersion}`} />
                        <img src={`/images/homePage/block5/Автократия.svg?v=${imageVersion}`} />
                    </div>
                </div>
            </div>
        </section>

        <section id='block6'>
            <div className='container-landing'>
                <div className='block6-intro'>
                    <h2>Коллекция из 50+ материалов: посмотрел, повторил, получил результат</h2>
                    <p>В Автократии все уже упаковано в готовые форматы. Выбирайте то, что нужно именно сейчас</p>
                    <div className='horizontal-line'></div>
                    <strong>Образовательные курсы</strong>
                </div>

                <div className='lessons'>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/3.png?v=${imageVersion}`}/>
                        <h2>Эффективный Яндекс.Директ для продажи автозапчастей</h2>
                        <p>Вы с нуля разберетесь в Яндекс Директе и своими руками запустите первую рекламную кампанию, чтобы получать заявки и контролировать результат, а не просто тратить бюджет.</p>
                    </div>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/17.png?v=${imageVersion}`}/>
                        <h2>Как участвовать в тендерах магазину запчастей и сервису?</h2>
                        <p>Для тех, кто давно смотрит в сторону тендеров, но каждый раз откладывает из-за ощущения, что там слишком сложно, запутанно и без отдельного специалиста не разобраться.</p>
                    </div>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/16.png?v=${imageVersion}`}/>
                        <h2>Как правильно пользоваться нормочасами?</h2>
                        <p>Что такое трудоемкость, как она считается, откуда берутся нормативы и как правильно пользоваться электронными каталогами, чтобы не ошибаться в расчетах и заказ-нарядах.</p>
                    </div>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/24.png?v=${imageVersion}`}/>
                        <h2>Как зарабатывать на свечах зажигания?</h2>
                        <p>Ошибки в подборе свечей зажигания - это возвраты, недовольные клиенты и потерянная прибыль. В мини-курсе разбираем практику для ежедневной работы.</p>
                    </div>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/6.png?v=${imageVersion}`}/>
                        <h2>Мастер-приемщик. Старт</h2>
                        <p>Стань мастером-приемщиком, который держит процесс и растит выручку. Все, что нужно с первого дня: от приема клиента до закрытия заказ-наряда.</p>
                    </div>
                    <div className='lesson-card'>
                        <img src={`${imageBaseUrl}/courses/2.png?v=${imageVersion}`}/>
                        <h2>Подбор запчастей</h2>
                        <p>Стань подборщиком, к которому возвращаются за каждой деталью. С нуля до профи: каталоги, VIN, аналоги, сложные случаи. Скорость и точность, которые приносят деньги магазину.</p>
                    </div>
                </div>

                <div className='course-wrap mobile-none'>
                    <img src={`/images/homePage/block6/courses.png?v=${imageVersion}`} />
                    <p>Постоянно добавляются новые курсы</p>
                </div>

                <div className='course-wrap mobile-show'>
                    <img src={`/images/homePage/block6/courses_phone.png?v=${imageVersion}`} />
                    <p>Постоянно добавляются новые курсы</p>
                </div>
            </div>
        </section>

         <section id='block7' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className='block7-intro'>
                    <h2>Собирать бизнес по частям или получить все в одном месте</h2>
                    <p>Почему попытки найти волшебную таблетку обходятся дороже, чем системный подход? Разбираем по пунктам</p>
                </div>

                <div className='business-parts'>
                    <div className='business-block'>
                        <div className='block-part-first'>
                            <h2>Самостоятельное плавание</h2>
                            <p>Чтение бесплатных каналов, просмотр YouTube, попытки что-то изменить методом проб и ошибок</p>
                        </div>
                        <div className='block-line'></div>
                        <h2 className='smaller-title'>Результат:</h2>
                        <p>Информация разрознена, часто устаревшая, нет системы. Так уходят годы на набивание собственных шишек, а бизнес остается хаотичным</p>
                    </div>
                    <div className='business-block'>
                        <div className='block-part-first'>
                            <h2>Академии и курсы</h2>
                            <p>Покупка курса, прохождение, получение сертификата</p>
                        </div>
                        <div className='block-line'></div>
                        <h2 className='smaller-title'>Результат:</h2>
                        <p>Знания часто остаются теорией. Возникают сложности с внедрением, сотрудники не мотивированы, а поддержки, когда что-то идет не так - просто нет</p>
                    </div>
                    <div className='business-block'>
                        <div className='block-part-first'>
                            <h2>Личный консультант</h2>
                            <p>Найм эксперта за 100–300 тыс. рублей на проект</p>
                        </div>
                        <div className='block-line'></div>
                        <h2 className='smaller-title'>Результат:</h2>
                        <p>Дорого. Мнение одного человека, ограниченное сроком контракта. Без выстроенной системы результаты быстро сходят на нет, и все возвращается на круги своя</p>
                    </div>
                </div>

                <div className='business-wrap'>
                    <img className='business-bg low-middle-none' src={`/images/homePage/block7/business.png?v=${imageVersion}`} />
                    <img className='low-middle-show monitor' src={`/images/homePage/block7/monitor.png?v=${imageVersion}`} />
                    <h2>Автократия</h2>
                    <p>Вступление в клуб, получение доступа ко всем материалам и сообществу</p>
                    <p className='bold'>Результат:</p>
                    <p>Курсы, платформа для сотрудников, база знаний с шаблонами, живые эфиры и разборы, закрытый чат с экспертами — все в одном месте</p>
                    <button className="button button-normal button-business"><span className="button-text" onClick={openRegisterModal}>
                        Начать бесплатно
                        <img className='telegram-icon low-middle-none' src={`/images/homePage/block1/tg.svg?v=${imageVersion}`} />
                    </span></button>
                </div>
            </div>
        </section>

        <section id='block8' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className='block8-intro'>
                    <h2>В клубе уже более 100 собственников СТО <br className='mobile-show' /> и магазинов запчастей</h2>
                    <p>Посмотрите, что они пишут</p>
                </div>
                
                <div className='slider-reviews'>
                    <button type='button' className='reviews-arrow reviews-arrow--left' onClick={goPrevReviewsPage}>
                      <img src={`/images/homePage/block8/arrow.svg?v=${imageVersion}`} />
                    </button>
                    <button type='button' className='reviews-arrow reviews-arrow--right' onClick={goNextReviewsPage}>
                      <img src={`/images/homePage/block8/arrow.svg?v=${imageVersion}`} />
                    </button>

                    <div className='reviews-viewport'>
                        <div className='reviews-track' style={{ transform: `translateX(-${reviewsPage * 100}%)` }}>
                            {Array.from({ length: reviewsPageCount }).map((_, pageIdx) => {
                                const from = pageIdx * REVIEWS_PER_PAGE;
                                const slice = reviews.slice(from, from + REVIEWS_PER_PAGE);
                                return (
                                    <div className='reviews-page' key={pageIdx}>
                                        {slice.map((content, idx) => (
                                            <div className='review-block' key={`${pageIdx}-${idx}`}>
                                                {content}
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className='reviews-dots' role='tablist'>
                        {Array.from({ length: reviewsPageCount }).map((_, i) => (
                            <button key={i} type='button' className={`reviews-dot ${i === reviewsPage ? 'is-active' : ''}`} onClick={() => goToReviewsPage(i)} aria-label={`Страница ${i + 1}`} aria-current={i === reviewsPage ? 'true' : 'false'}/>
                        ))}
                    </div>
                </div>
            </div>
        </section>

        <section id='block9'>
            <div className='container-landing'>
                <div className='block9-intro'>
                    <h2>Сколько стоит закрыть все вопросы по ведению автобизнеса, чтобы расти системно?</h2>
                </div>

                <div className='price-block'>
                    <img className='price-bg low-middle-none' src={`/images/homePage/block9/block-bg.png?v=${imageVersion}`} />
                    <img className='price-bg low-middle-show' src={`/images/homePage/block9/block-phone-bg.png?v=${imageVersion}`} />
                    <img className='price-logo' src={`/images/logo_dark1.png?v=${imageVersion}`} />
                    <p>В подписку входят:</p>
                    <ul>
                        <li>Доступ ко всем курсам</li>
                        <li>Доступ к платформе для обучения сотрудников (до 10 человек)</li>
                        <li>Доступ к базе знаний (шаблоны, чек-листы, регламенты)</li>
                        <li>Доступ к записям всех мастер-классов, эфиров и разборов</li>
                        <li>Участие в закрытом Telegram-чате</li>
                        <li>Доступ ко всем обновлениям контента</li>
                    </ul>

                    <div className='subscribe-block'>
                        <p>Ежемесячная подписка</p>
                        <p className='price'><strong>5 000 ₽</strong>/месяц</p>
                    </div>

                    <button className="button button-normal button-price" onClick={openRegisterModal}><span className="button-text">Попробовать бесплатно</span></button>
                </div>
            </div>
        </section>

        <section id='block10'>
            <div className='container-landing'>
                <div className='block10-intro'>
                    <h2>Ответы на частые вопросы</h2>
                </div>

                <div className='questions'>
                    <div className={`question-block ${openItems.includes(0) ? 'open' : ''}`} onClick={() => toggleItem(0)}>
                        <h2>У меня всего одна точка. Подойдет?</h2>
                        <p>Да. Большинство участников — владельцы 1–2 точек, которые хотят выйти на новый уровень</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                    <div className={`question-block ${openItems.includes(1) ? 'open' : ''}`} onClick={() => toggleItem(1)}>
                        <h2>Нет времени на обучение. Как быть?</h2>
                        <p>Уроки короткие — 15–20 минут. Их можно смотреть с телефона между заказами, в очереди или вечером</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                    <div className={`question-block ${openItems.includes(2) ? 'open' : ''}`} onClick={() => toggleItem(2)}>
                        <h2>Могу я обучать сотрудников?</h2>
                        <p>Да. В подписку входит платформа для обучения до 10 сотрудников. Вы добавляете людей — они получают доступ к курсам. Вы видите прогресс, тесты и их рейтинг</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                    <div className={`question-block ${openItems.includes(3) ? 'open' : ''}`} onClick={() => toggleItem(3)}>
                        <h2>Как отменить подписку, если не подойдет?</h2>
                        <p>В любой момент в личном кабинете, «Тариф и оплата»</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                    <div className={`question-block ${openItems.includes(4) ? 'open' : ''}`} onClick={() => toggleItem(4)}>
                        <h2>Что входит в пробный период?</h2>
                        <p>По одному уроку из всех курсов. Этого достаточно, чтобы оценить качество и понять, подходит ли вам формат</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                    <div className={`question-block ${openItems.includes(5) ? 'open' : ''}`} onClick={() => toggleItem(5)}>
                        <h2>Почему вам можно доверять?</h2>
                        <p>За нами — 3 собственных автосервиса и 20 магазинов запчастей. Все курсы и шаблоны проверены в реальных бизнесах</p>
                        <button className='open-button'>
                            <img className='stars' src={`/images/homePage/block10/plus.svg?v=${imageVersion}`} />
                        </button>
                    </div>
                </div>
            </div>
        </section>

        <section id='block11' style={{ display: 'none' }}>
            <div className='container-landing'>
                <div className='system-wrap'>
                    <img className='mobile-none' src={`/images/homePage/block11/bg.png?v=${imageVersion}`} />
                    <img className='mobile-show' src={`/images/homePage/block11/bg-phone.png?v=${imageVersion}`} />
                    <h2>Вы либо строите систему, либо работаете в ней 24/7</h2>
                    <p>Автократия для тех, кто выбирает первое. Готовые курсы, обучение сотрудников, шаблоны, эфиры и чат с теми, кто уже прошел этот путь. Все, чтобы бизнес работал на вас , а не вы на него</p>
                    <button className="button button-normal button-system"><span className="button-text" onClick={openRegisterModal}>Начать строить систему</span></button>
                </div>
            </div>
        </section>
        <AuthModal 
          isOpen={isAuthModalOpen} 
          onClose={closeAuthModal}
          onLoginSuccess={() => {}}
          onSwitchToRegister={handleSwitchToRegister}
          onSwitchToForgotPassword={handleSwitchToForgotPassword}
        />

        <RegisterModal 
          isOpen={isRegisterModalOpen}
          onClose={closeRegisterModal}
          onRegisterSuccess={() => {}}
          onSwitchToAuth={handleSwitchToAuth}
        />

        <ForgotPasswordModal 
          isOpen={isForgotPasswordModalOpen}
          onClose={closeForgotPasswordModal}
          onSwitchToAuth={handleSwitchToAuthFromForgot}
        />
        </>
    );
};

export default HomePage;