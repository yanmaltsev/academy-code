import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import AuthModal from '../../AuthModal/AuthModal';
import ProfileModal from '../../ProfileModal/ProfileModal';
import FeedbackModal from '../../FeedbackModal/FeedbackModal';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [remainingDays, setRemainingDays] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [pageAccess, setPageAccess] = useState({}); // Права доступа к страницам
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      loadUserProfile(parsedUser);
      loadUserAccess(parsedUser.id);
    }
  }, []);

  const loadUserProfile = async (userData) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/user/profile', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
        setUserProfile(data.user);
        const days = getRemainingDays(data.user.unsubscription_until);
        setRemainingDays(days);
      }
    } catch (error) {
      console.error('Ошибка загрузки профиля:', error);
    }
  };

  // Загрузка прав доступа пользователя
  const loadUserAccess = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/user/access`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
        // Преобразуем массив доступа в объект для удобства
        const accessMap = {};
        data.access.forEach(item => {
          accessMap[item.id_page] = item.id_access;
        });
        setPageAccess(accessMap);
      }
    } catch (error) {
      console.error('Ошибка загрузки прав доступа:', error);
    }
  };

  // Проверка доступа к странице
  const hasPageAccess = (pageName, requiredAccess = 1) => {
    // Если пользователь LPR или директор, даем полный доступ
    if (user?.positions?.some(position => 
      position?.name === 'lpr' || position?.name === 'director'
    )) {
      return true;
    }

    // Ищем ID страницы по имени
    const pageIds = {
      'employees': 2,
      'disk': 1
    };

    const pageId = pageIds[pageName];
    if (!pageId) return false;

    // Проверяем наличие доступа в таблице access
    const access = pageAccess[pageId];
    return access !== undefined && access >= requiredAccess;
  };

  const openMainPage = () => {
    // Если мы уже на главной, делаем reload
    if (location.pathname === '/') {
      window.location.reload();
    } else {
      // Если не на главной, переходим на главную и делаем reload
      window.location.href = '/';
    }
  };

  const openAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const openProfileModal = () => {
    setIsProfileModalOpen(true);
    setIsProfileDropdownOpen(false);
  };

  const closeProfileModal = () => {
    setIsProfileModalOpen(false);
  };

  const toggleProfileDropdown = () => {
    setIsProfileDropdownOpen(!isProfileDropdownOpen);
  };

  const closeProfileDropdown = () => {
    setIsProfileDropdownOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setUserProfile(null);
    setPageAccess({});
    closeProfileDropdown();
    window.location.reload();
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    loadUserProfile(userData);
    loadUserAccess(userData.id);
    closeAuthModal();
  };

  const handleOpenBot = () => {
    // ссылка на Telegram бота
    window.open('https://t.me/avtokratiya_club_bot', '_blank');
  };

  const handleOpenSupportChat = () => {
    // Открытие чата поддержки
    window.open('https://t.me/help_academy_avtokratiya', '_blank');
    closeProfileDropdown();
  };

  const openFeedbackModal = () => {
    setIsFeedbackModalOpen(true);
    setIsProfileDropdownOpen(false);
  };

  const closeFeedbackModal = () => {
    setIsFeedbackModalOpen(false);
  };

  const getRemainingDays = (dateStr) => {
    if (!dateStr || dateStr === '31.12.3000') return null;
    
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const [day, month, year] = dateStr.split('.');
      const subscriptionEnd = new Date(year, month - 1, day);
      subscriptionEnd.setHours(0, 0, 0, 0);
      
      const diffTime = subscriptionEnd.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return diffDays;
    } catch (error) {
      console.error('Ошибка расчета дней:', error);
      return null;
    }
  };

  const formatSubscriptionText = (userProfile) => {
    if (!userProfile || !userProfile.unsubscription_until) {
      return 'Подписка активна';
    }
    
    if (userProfile.unsubscription_until === '31.12.3000') {
      return 'Безлимитный доступ';
    }
    
    const remainingDays = getRemainingDays(userProfile.unsubscription_until);
    if (remainingDays === null) return 'Подписка активна';
    
    if (remainingDays > 0) {
      const pluralizeDays = (n) => {
        if (n % 10 === 1 && n % 100 !== 11) return 'день';
        if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) return 'дня';
        return 'дней';
      };
      
      return `Подписка активна ещё ${remainingDays} ${pluralizeDays(remainingDays)}`;
    } else if (remainingDays === 0) {
      return 'Подписка заканчивается сегодня';
    } else {
      return 'Подписка истекла';
    }
  };

  const getSubscriptionClass = (userProfile) => {
    if (!userProfile || !userProfile.unsubscription_until) {
      return 'subscription-normal';
    }
    
    const remainingDays = getRemainingDays(userProfile.unsubscription_until);
    if (remainingDays === null) return 'subscription-normal';
    
    if (remainingDays <= 3) {
      return 'subscription-danger';
    } else {
      return 'subscription-normal';
    }
  };

  // Функция для проверки активного состояния ссылки "Обучение"
  const isTrainingActive = (isActive) => {
    const path = location.pathname;
    return isActive || path.includes('/course') || path.includes('/lesson');
  };

  // Функция для проверки активного состояния ссылки "Сотрудники"
  const isEmployeesActive = (isActive) => {
    const path = location.pathname;
    return isActive || path.includes('/employee');
  };

  // Функция для проверки активного состояния ссылки "Диск"
  const isDiskActive = (isActive) => {
    const path = location.pathname;
    return isActive || path.includes('/disk');
  };

  const isSubscriptionClickable = () => {
    if (!userProfile || !userProfile.unsubscription_until) return false;
    
    if (userProfile.unsubscription_until === '31.12.3000') return false;
    
    const days = remainingDays !== null ? remainingDays : getRemainingDays(userProfile.unsubscription_until);
    return days !== null && days <= 3;
  };

  // Закрытие выпадающего меню при клике вне его области
  const handleClickOutside = useCallback((event) => {
    if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
      setIsProfileDropdownOpen(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  return (
    <>
      <header className="header">
        <div className="container">
          <div className="header-content">
            {/* Логотип */}
            <img 
              src="/images/logo1.png" 
              alt="Автократия" 
              className="logo-image"
              onClick={openMainPage}
            />

            {user && (
              <nav className="header-nav">
                <NavLink 
                  to="/" 
                  className={({ isActive }) => 
                    `nav-link ${isActive ? 'nav-link-active' : ''}`
                  }
                  end
                >
                  Главная
                </NavLink>

                <NavLink 
                  to="/courses" 
                  className={({ isActive }) => 
                    `nav-link ${isTrainingActive(isActive) ? 'nav-link-active' : ''}`
                  }
                >
                  Обучение
                </NavLink>

                {/* Показываем ссылку на Диск если есть доступ */}
                {hasPageAccess('disk', 1) && (
                  <NavLink 
                    to="/disk" 
                    className={({ isActive }) => 
                      `nav-link ${isDiskActive(isActive) ? 'nav-link-active' : ''}`
                    }
                  >
                    Диск
                  </NavLink>
                )}
                
                {/* Показываем ссылку на Сотрудников если есть доступ */}
                {hasPageAccess('employees', 1) && (
                  <NavLink 
                    to="/employees" 
                    className={({ isActive }) => 
                      `nav-link ${isEmployeesActive(isActive) ? 'nav-link-active' : ''}`
                    }
                  >
                    Сотрудники
                  </NavLink>
                )}
              </nav>
            )}
          
            {user ? (
              <div className="user-menu">
                <div className="subscription-info">
                  <span 
                    className={getSubscriptionClass(userProfile)} 
                    onClick={isSubscriptionClickable() ? handleOpenBot : undefined} 
                    style={{cursor: isSubscriptionClickable() ? 'pointer' : 'default'}}
                  >
                    {formatSubscriptionText(userProfile)}
                  </span>
                </div>
                
                <div className="profile-dropdown-container" ref={profileDropdownRef}>
                  <button className="button button-white" onClick={toggleProfileDropdown}>
                    <svg className="profile-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                    <span className="button-text">{user.name}</span>
                  </button>
                  
                  <div className={`profile-dropdown ${isProfileDropdownOpen ? 'profile-dropdown-open' : ''}`}>
                    <div className="profile-dropdown-item" onClick={openProfileModal}>
                      <svg className="profile-dropdown-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                      <span>Мой профиль</span>
                    </div>
                    
                    <div className="profile-dropdown-item" onClick={handleOpenSupportChat}>
                      <svg className="profile-dropdown-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
                      </svg>
                      <span>Чат поддержки</span>
                    </div>
                    
                    <div className="profile-dropdown-item" onClick={openFeedbackModal}>
                      <svg className="profile-dropdown-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                      </svg>
                      <span>Обратная связь</span>
                    </div>
                    
                    <div className="profile-dropdown-divider"></div>
                    
                    <div className="profile-dropdown-item profile-dropdown-item-logout" onClick={handleLogout}>
                      <svg className="profile-dropdown-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" y1="12" x2="9" y2="12"/>
                      </svg>
                      <span>Выход</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <button className="button button-primary" onClick={openAuthModal}>
                <svg className="login-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                  <polyline points="10 17 15 12 10 7"/>
                  <line x1="15" y1="12" x2="3" y2="12"/>
                </svg>
                <span className="button-text">Войти</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
      />
      <ProfileModal 
        isOpen={isProfileModalOpen} 
        onClose={closeProfileModal}
        user={user}
        onLogout={handleLogout}
      />
      <FeedbackModal 
        isOpen={isFeedbackModalOpen} 
        onClose={closeFeedbackModal}
        userId={user?.id}
      />
    </>
  );
};

export default Header;