import React, { useState, useEffect } from 'react';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import AuthModal from '../../AuthModal/AuthModal';
import ProfileModal from '../../ProfileModal/ProfileModal';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [remainingDays, setRemainingDays] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      loadUserProfile(parsedUser);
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

  const openMainPage = () => {
    navigate(`/`);
  };

  const openAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const openProfileModal = () => {
    setIsProfileModalOpen(true);
  };

  const closeProfileModal = () => {
    setIsProfileModalOpen(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setUserProfile(null);
    window.location.reload();
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    loadUserProfile(userData);
    closeAuthModal();
  };

  const handleOpenBot = () => {
    // ссылка на Telegram бота
    window.open('https://t.me/avtokratiya_club_bot', '_blank');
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

  const isSubscriptionClickable = () => {
    if (!userProfile || !userProfile.unsubscription_until) return false;
    
    if (userProfile.unsubscription_until === '31.12.3000') return false;
    
    const days = remainingDays !== null ? remainingDays : getRemainingDays(userProfile.unsubscription_until);
    return days !== null && days <= 3;
  };

  return (
    <>
    <header className="header">
      <div className="container">
        <div className="header-content">
          {/* Логотип */}
            <img 
              src="/images/logo.png" 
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
                
                {user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'director') && (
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
                  <span className={getSubscriptionClass(userProfile)} onClick={isSubscriptionClickable() ? handleOpenBot : undefined} style={{cursor: 'pointer'}}>
                    {formatSubscriptionText(userProfile)}
                  </span>
                </div>
                <button className="button button-white" onClick={openProfileModal}>
                  <svg className="profile-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                  <span className="button-text">Профиль</span>
                </button>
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
    </>
  );
};

export default Header;