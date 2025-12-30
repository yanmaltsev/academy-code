import React, { useState, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import AuthModal from '../../AuthModal/AuthModal';
import ProfileModal from '../../ProfileModal/ProfileModal';
import './Header.css';

const Header = () => {
  const navigate = useNavigate();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);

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

  // Функция для форматирования имени и должности
  const getUserInfoText = () => {
    if (!userProfile) return null;

    const name = userProfile.name || '';
    const positions = userProfile.positions || [];
  
    let result = '';

    // Добавляем имя и фамилию, если есть
    if (name) {
      result += `${name}`.trim();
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

  const userInfoText = getUserInfoText();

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
                >
                  Обучение
                </NavLink>
                
                {user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'director') && (
                  <NavLink 
                    to="/employees" 
                    className={({ isActive }) => 
                      `nav-link ${isActive ? 'nav-link-active' : ''}`
                    }
                  >
                    Сотрудники
                  </NavLink>
                )}
                
                <NavLink 
                  onClick={openProfileModal}
                  className='nav-link'
                >
                  Профиль
                </NavLink>
              </nav>
            )}
          
            {user ? (
              <div className="user-menu">
                {/* Информация о пользователе (имя и должность) */}
                {userInfoText && (
                  <div className="badge">
                    {userInfoText}
                  </div>
                )}
                {user?.positions?.some(position => position?.name === 'lpr') && (
                  <div className="badge">
                    ЛПР
                  </div>
                )}
                {/* <button className="button button-white" onClick={openProfileModal}>
                  <svg className="profile-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                  <span className="button-text">Профиль</span>
                </button> */}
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