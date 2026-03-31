import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import ProfileModal from '../../Modal/AcademyAvtokratiya/ProfileModal/ProfileModal';
import FeedbackModal from '../../Modal/AcademyAvtokratiya/FeedbackModal/FeedbackModal';
import Icon from '../../UI/Icon/Icon';
import './HeaderUser.css';

const HeaderUser = ({ toggleSidebar, isMobile, isMobileMenuOpen }) => {
  const location = useLocation();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [remainingDays, setRemainingDays] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [pageAccess, setPageAccess] = useState({});
  const profileDropdownRef = useRef(null);

  const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');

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
      const response = await fetch('http://localhost:5000/api/user/profile', {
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

  const loadUserAccess = async (userId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:5000/api/user/access`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();
      if (data.success) {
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
    window.location.href = '/';
  };

  const handleOpenBot = () => {
    window.open('https://t.me/avtokratiya_club_bot', '_blank');
  };

  const handleOpenSupportChat = () => {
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
      return '';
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

  const formatSubscriptionIcon = (userProfile) => {
    if (!userProfile || !userProfile.unsubscription_until) {
      return '';
    }
    
    if (userProfile.unsubscription_until === '31.12.3000') {
      return 'star_green';
    }
    
    const remainingDays = getRemainingDays(userProfile.unsubscription_until);
    if (remainingDays === null) return 'time_yellow';
    
    if (remainingDays > 3) {
      return `time_yellow`;
    } else {
      return 'time_red';
    }
  };

  const getSubscriptionClass = (userProfile) => {
    if (!userProfile || !userProfile.unsubscription_until) {
      return 'subscription-normal';
    }
    
    const remainingDays = getRemainingDays(userProfile.unsubscription_until);
    if (remainingDays === null) return 'subscription-wonderful';
    
    if (remainingDays <= 3) {
      return 'subscription-danger';
    } else {
      return 'subscription-normal';
    }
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

  const isSubscriptionClickable = () => {
    if (!userProfile || !userProfile.unsubscription_until) return false;
    
    if (userProfile.unsubscription_until === '31.12.3000') return false;
    
    const days = remainingDays !== null ? remainingDays : getRemainingDays(userProfile.unsubscription_until);
    return days !== null && days <= 3;
  };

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

  const getLogoUrl = () => {
    return isAvtokratiyaPage ? '/images/logo_avtokratiya_light.svg' : '/images/logo_light.png';
  };

  return (
    <>
      <header className="header">
        <div className="container">
          <div className={`header-content header-content-light ${isMobile ? 'mobile' : ''}`}>
            
            <div className="header-content-left">
              {isMobile && (
                <img 
                    src={getLogoUrl()}
                    alt="Автократия" 
                    className="logo-image"
                    height="32px"
                    onClick={openMainPage}
                  />
              )}
            </div>
            
            <div className="user-menu">
              {/* {isMobile && (
                <button className="mobile-menu-button">
                  <Icon 
                    url='/images/icons/star_circle.svg'
                    width="40px" 
                    height="40px"
                  />
                </button>
              )} */}
              {!isMobile && (
                <div className="subscription-info">
                  <Icon url={`/images/icons/${formatSubscriptionIcon(userProfile)}.svg`}/>
                  <span 
                    className={getSubscriptionClass(userProfile)} 
                    onClick={isSubscriptionClickable() ? handleOpenBot : undefined} 
                    style={{cursor: isSubscriptionClickable() ? 'pointer' : 'default'}}
                  >
                    {formatSubscriptionText(userProfile)}
                  </span>
                </div>
              )}
                
              <div className="profile-dropdown-container" ref={profileDropdownRef}>
                {!isMobile ?
                  (<button className="header-button" onClick={toggleProfileDropdown}>
                    <Icon url='/images/icons/profile_circle.svg' width="28px" height="28px"/>
                    <span className="button-text">{user?.name}</span>
                    <Icon url='/images/icons/arrow_down.svg' width="10px" height="5px"/>
                  </button>) :
                  (
                    <button style={{background: "none", border: "none", alignItems: "center", display: "flex"}} onClick={toggleProfileDropdown}>
                      <Icon url='/images/icons/profile_circle_header.svg' width="40px" height="40px"/>
                    </button>)
                }
                
                <div className={`profile-dropdown ${isProfileDropdownOpen ? 'profile-dropdown-open' : ''}`}>
                  <div style={{margin:"10px"}}>
                    <div className="profile-dropdown-item" onClick={openProfileModal}>
                      <Icon url='/images/icons/profile_menu.svg' width="15px"/>
                      <span>Мой профиль</span>
                    </div>
                    
                    <div className="profile-dropdown-item" onClick={handleOpenSupportChat}>
                      <Icon url='/images/icons/chat_menu.svg' width="15px"/>
                      <span>Чат поддержки</span>
                    </div>
                    
                    <div className="profile-dropdown-item" onClick={openFeedbackModal}>
                      <Icon url='/images/icons/feedback_menu.svg' width="15px"/>
                      <span>Обратная связь</span>
                    </div>
                    
                    <div className="profile-dropdown-divider"></div>
                    
                    <div className="profile-dropdown-item profile-dropdown-item-logout" onClick={handleLogout}>
                      <Icon url='/images/icons/exit_menu.svg' width="15px"/>
                      <span>Выход</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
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

export default HeaderUser;