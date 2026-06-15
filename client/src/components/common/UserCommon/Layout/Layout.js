import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { Navigate, useLocation } from 'react-router-dom';
import Header from '../NotAuthorized/Header/Header';
import OnboardingModal from '../../../Modal/AcademyAvtokratiya/OnboardingModal/OnboardingModal';
import Menu from '../Authorized/Menu/Menu';
import HeaderUser from '../Authorized/HeaderUser/HeaderUser';
import FooterUser from '../Authorized/FooterUser/FooterUser';
import Footer from '../NotAuthorized/Footer/Footer';
import './Layout.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const SupportButton = ({ show, onHide, onOpen }) => {
  if (!show) return null;
  
  return ReactDOM.createPortal(
    <div className="support-button-container">
      <div className="support-button" onClick={onOpen}>
        <img 
          src='/images/icons/chat_menu.svg' 
          alt="Чат поддержки" 
          className="support-icon"
        />
        <button 
          className="support-close-btn"
          onClick={(e) => {
            e.stopPropagation();
            onHide();
          }}
          aria-label="Закрыть"
        >
          ×
        </button>
      </div>
    </div>,
    document.body
  );
};

const FloatingTelegramButton = ({ user, show, onHide }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!show) return null;

  const needSync = (user.tg === null || user.tg === undefined || user.tg === '') && !user.unlimited;
  const urlChat = needSync 
    ? `https://t.me/avtokratiya_club_bot?start=sync_platform_${user.id}` 
    : (user.unlimited 
        ? 'https://t.me/+t3XSeLjigmtiMTgy' 
        : 'https://t.me/+nuhtkT0-xto4NGQy');
  
  const urlChannel = needSync 
    ? `https://t.me/avtokratiya_club_bot?start=sync_platform_${user.id}` 
    : (user.unlimited 
        ? 'https://t.me/+CCZKGg06wlswZmEy' 
        : 'https://t.me/+tQSnpmenaH8yYmFi');

  const handleChatClick = () => {
    window.open(urlChat, '_blank');
    setIsExpanded(false);
  };

  const handleChannelClick = () => {
    window.open(urlChannel, '_blank');
    setIsExpanded(false);
  };

  const handleHide = (e) => {
    e.stopPropagation();
    onHide();
    setIsExpanded(false);
  };

  return ReactDOM.createPortal(
    <div 
      className={`floating-tg-container ${isExpanded ? 'expanded' : ''}`}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
    >
      <div className="floating-tg-button">
        <img 
          src='/images/icons/tg_white.svg' 
          alt="Telegram" 
          className="tg-icon"
        />
        <button 
          className="tg-close-btn"
          onClick={handleHide}
          aria-label="Закрыть"
        >
          ×
        </button>
      </div>

      <div className="tg-expanded-buttons">
        <button 
          className="tg-expanded-btn"
          onClick={handleChatClick}
        >
          <img src='/images/icons/tg_white.svg' alt="Chat" />
          Чат
        </button>
        <button 
          className="tg-expanded-btn"
          onClick={handleChannelClick}
        >
          <img src='/images/icons/tg_white.svg' alt="Channel" />
          Канал
        </button>
      </div>
    </div>,
    document.body
  );
};

const Layout = ({ children, pageId, fallbackPath = '/' }) => {
  const [user, setUser] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [isEmailConfirmed, setIsEmailConfirmed] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(true);
  const [accessChecked, setAccessChecked] = useState(false);
  const [hasAccess, setHasAccess] = useState(true);
  const [showSupportIcon, setShowSupportIcon] = useState(true);
  const [showTgButton, setShowTgButton] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const checkPerformed = useRef(false);
  const location = useLocation();
  
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });

  const publicRoutes = ['/', '/terms', '/privacy', '/join', '/confirm-email'];

  const isLprOrExpert = useCallback(() => {
    if (!user) return false;
    return user?.positions?.some(position => 
      position?.name === 'lpr' || position?.name === 'expert'
    );
  }, [user]);

  // Отслеживание для Яндекс.Метрики
  useEffect(() => {
    if (window.ym) {
      window.ym(109282622, 'hit', location.pathname + location.search);
    }
  }, [location]);

  // Проверка должностей пользователя
  const checkUserPositions = (userData) => {
    try {
      const user = JSON.parse(userData);
      return user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'expert');
    } catch (error) {
      console.error('Ошибка проверки должностей:', error);
      return false;
    }
  };

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 1024;
      setIsMobile(mobile);
      if (!mobile) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const supportHiddenUntil = localStorage.getItem('supportHiddenUntil');
    if (supportHiddenUntil) {
      const hiddenUntil = new Date(parseInt(supportHiddenUntil));
      const now = new Date();
      if (now < hiddenUntil) {
        setShowSupportIcon(false);
      } else {
        localStorage.removeItem('supportHiddenUntil');
        setShowSupportIcon(true);
      }
    }
  }, []);

  useEffect(() => {
    const tgHiddenUntil = localStorage.getItem('tgButtonHiddenUntil');
    if (tgHiddenUntil) {
      const hiddenUntil = new Date(parseInt(tgHiddenUntil));
      const now = new Date();
      if (now < hiddenUntil) {
        setShowTgButton(false);
      } else {
        localStorage.removeItem('tgButtonHiddenUntil');
        setShowTgButton(true);
      }
    }
  }, []);

  // Функция для скрытия иконки на 12 часов
  const hideSupportIcon = useCallback(() => {
    const twelveHoursLater = Date.now() + (12 * 60 * 60 * 1000);
    localStorage.setItem('supportHiddenUntil', twelveHoursLater.toString());
    setShowSupportIcon(false);
  }, []);

  const hideTgButton = useCallback(() => {
    const twelveHoursLater = Date.now() + (12 * 60 * 60 * 1000);
    localStorage.setItem('tgButtonHiddenUntil', twelveHoursLater.toString());
    setShowTgButton(false);
  }, []);

  // Функция для открытия чата поддержки
  const openSupportChat = useCallback(() => {
    window.open('https://t.me/help_academy_avtokratiya', '_blank');
  }, []);

  const toggleSidebar = () => {
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen);
    } else {
      const newState = !isSidebarCollapsed;
      setIsSidebarCollapsed(newState);
      localStorage.setItem('sidebarCollapsed', newState);
    }
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };
  
  // Загрузка пользователя из localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
      } catch (error) {
        console.error('Ошибка парсинга user:', error);
      }
    }
  }, []);

  // Проверка подтверждения почты и прав доступа
  useEffect(() => {
    const checkAuthAndAccess = async () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      // Если пользователь не авторизован
      if (!token || !userData) {
        setCheckingEmail(false);
        setAccessChecked(true);
        setHasAccess(true); // Для неавторизованных доступ открыт
        return;
      }

      // Проверяем токен на истечение
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        
        if (new Date() > expiryDate) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          setUser(null);
          setCheckingEmail(false);
          setAccessChecked(true);
          setHasAccess(true);
          return;
        }
      } catch (error) {
        console.error('Ошибка проверки токена:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setCheckingEmail(false);
        setAccessChecked(true);
        setHasAccess(true);
        return;
      }

      try {
        // Получаем профиль пользователя (содержит и статус почты)
        const response = await fetch(`${API_BASE_URL}/user/profile`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        
        if (data.success) {
          // Проверяем подтверждение почты
          const emailConfirmed = data.user?.email_confirmation || false;
          setIsEmailConfirmed(emailConfirmed);
          
          // Обновляем user в state
          if (data.user && JSON.stringify(data.user) !== JSON.stringify(user)) {
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
          }

          // Если есть pageId, проверяем права доступа
          if (pageId) {
            // Проверяем, является ли пользователь LPR
            const isLpr = checkUserPositions(userData);
            
            if (isLpr) {
              setHasAccess(true);
            } else {
              // Проверяем доступ к конкретной странице
              try {
                const accessResponse = await fetch(`${API_BASE_URL}/user/access`, {
                  method: 'GET',
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  }
                });

                const accessData = await accessResponse.json();
                
                if (accessData.success) {
                  const pageAccess = accessData.access.find(item => item.id_page === pageId);
                  const hasPageAccess = pageAccess?.id_access === 1 || pageAccess?.id_access === 2;
                  setHasAccess(hasPageAccess);
                } else {
                  setHasAccess(false);
                }
              } catch (error) {
                console.error('Ошибка загрузки прав доступа:', error);
                setHasAccess(false);
              }
            }
          } else {
            setHasAccess(true); // Если нет pageId, доступ открыт
          }
        } else {
          setIsEmailConfirmed(false);
          setHasAccess(false);
        }
      } catch (error) {
        console.error('Ошибка проверки данных:', error);
        setIsEmailConfirmed(false);
        if (pageId) {
          setHasAccess(false);
        }
      } finally {
        setCheckingEmail(false);
        setAccessChecked(true);
      }
    };

    checkAuthAndAccess();
  }, [pageId]); // Добавляем pageId в зависимости

  useEffect(() => {
    const checkOnboarding = async () => {
      if (user && user.onboarding === false && user.email_confirmation === true) {
        setShowOnboarding(true);
      };
    }

    if (user && user.id) {
      checkOnboarding();
    }
  }, [user]);

  // Функция завершения онбординга
  const handleOnboardingComplete = (success) => {
    if (success) {
      setShowOnboarding(false);
      setOnboardingCompleted(true);
      // Обновляем пользователя в state
      if (user) {
        const updatedUser = { ...user, onboarding: true };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    }
  };

  const isAuthenticated = !!user;
  const isOnboardingActive = isAuthenticated && showOnboarding;
  const isPublicRoute = publicRoutes.includes(location.pathname);
  
  // Проверяем, нужно ли делать редирект для авторизованных пользователей с неподтвержденной почтой
  const shouldRedirectEmail = isAuthenticated && 
                              !checkingEmail && 
                              !isEmailConfirmed && 
                              !isPublicRoute;

  // Проверяем доступ к защищенным страницам
  const shouldRedirectAccess = isAuthenticated && 
                               !checkingEmail && 
                               accessChecked && 
                               !hasAccess;

  // Пока проверяем данные, ничего не показываем
  if (isAuthenticated && (checkingEmail || !accessChecked)) {
    return null;
  }

  // Редирект при неподтвержденной почте
  if (shouldRedirectEmail) {
    return <Navigate to="/" replace />;
  }

  // Редирект при отсутствии доступа
  if (shouldRedirectAccess) {
    return <Navigate to={fallbackPath} replace />;
  }

  return (
    <div className={isAuthenticated ? `app-layout ${isOnboardingActive ? 'onboarding-active' : ''}` : "layout"}>
      {isAuthenticated ?
        <>
          {isMobile && isMobileMenuOpen && (
            <div className="mobile-menu-overlay" onClick={closeMobileMenu}>
              <button className="mobile-close-button" onClick={closeMobileMenu}>
                <Icon url='/images/icons/close_white.svg' width="32px" height="32px"/>
              </button>
            </div>
          )}
          
          <Menu 
            isCollapsed={isSidebarCollapsed} 
            toggleSidebar={toggleSidebar}
            isMobile={isMobile}
            isMobileOpen={isMobileMenuOpen}
            closeMobileMenu={closeMobileMenu}
          />
          
          <div className={`right-panel ${isSidebarCollapsed ? 'expanded' : ''} ${isMobile ? 'mobile' : ''}`}>
            <HeaderUser 
              toggleSidebar={toggleSidebar} 
              isMobile={isMobile}
              isMobileMenuOpen={isMobileMenuOpen}
            />
            <main className="main-content" onClick={isMobile ? closeMobileMenu : undefined}>
              {children}
            </main>
          </div>
          
          <FooterUser />
          {/* Передаем пропсы в SupportButton */}
          <SupportButton 
            show={isAuthenticated && showSupportIcon}
            onHide={hideSupportIcon}
            onOpen={openSupportChat}
          />
          <FloatingTelegramButton 
            user={user}
            show={isAuthenticated && showTgButton && isLprOrExpert()}
            onHide={hideTgButton}
          />
          <OnboardingModal 
            isOpen={showOnboarding}
            onClose={handleOnboardingComplete}
            userId={user?.id}
          />
        </>
        :
        <>
          <Header />
          <main className="main-content-unauthorized">
            {children}
          </main>
          <Footer />
        </>
      }
    </div>
  );
};

export default Layout;