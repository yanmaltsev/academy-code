import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import ProfileModal from '../../../../Modal/AcademyAvtokratiya/ProfileModal/ProfileModal';
import FeedbackModal from '../../../../Modal/AcademyAvtokratiya/FeedbackModal/FeedbackModal';
import PaymentModal from '../../../../Modal/AcademyAvtokratiya/PaymentModal/PaymentModal';
import Icon from '../../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../../api/api';
import './HeaderUser.css';

const HeaderUser = ({ toggleSidebar, isMobile, isMobileMenuOpen }) => {
  const location = useLocation();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef(null);
  const [avatarVersion, setAvatarVersion] = useState(Date.now());

  // Проверка, является ли пользователь LPR или эксперт
  const isLPR = user?.positions?.some(position => position?.name === 'lpr' || position?.name === 'expert');

  const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

  // Функция для обрезки имени
  const truncateName = (name, maxLength = 10) => {
    if (!name) return '';
    if (name.length <= maxLength) return name;
    return name.slice(0, maxLength) + '...';
  };

  // Проверка, нужно ли показывать тарифы и оплату
  const shouldShowPayment = () => {
    return isLPR && userProfile?.email_confirmation;
  };

  // Проверка, нужно ли показывать кнопку "Оформить подписку" в меню
  const shouldShowBuySubscription = () => {
    return isLPR && userProfile?.email_confirmation && !userProfile?.unlimited && userProfile?.unsubscription_until === null;
  };

  // Функция для обработки клика по подписке в хедере
  const handleSubscriptionClick = () => {
    openPaymentModal();
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      loadUserProfile();
      loadUserAccess();
    }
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
        setUserProfile(data.user);
        setAvatarVersion(Date.now());
      }
    } catch (error) {
      console.error('Ошибка загрузки профиля:', error);
    }
  };

  const loadUserAccess = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/user/access`, {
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

  const openPaymentModal = () => {
    setIsPaymentModalOpen(true);
    setIsProfileDropdownOpen(false);
  };

  const closePaymentModal = () => {
    setIsPaymentModalOpen(false);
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
    closeProfileDropdown();
    window.location.href = '/';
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
    if (!dateStr) return null;
    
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
    if (!userProfile) {
      return '';
    }
    
    if (userProfile.unlimited) {
      return 'Безлимитный доступ';
    }

    if (userProfile.email_confirmation && userProfile.unsubscription_until === null) {
      return 'Оформить подписку';
    }

    if (!userProfile.email_confirmation && userProfile.unsubscription_until === null) {
      return 'Нет подписки';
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
    if (!userProfile) {
      return 'star_black';
    }
    
    if (userProfile.unlimited) {
      return 'star_green';
    }

    if (userProfile.unsubscription_until === null) {
      return 'star_black';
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
    if (!userProfile) {
      return 'subscription-normal';
    }
    
    if (userProfile.unlimited) {
      return 'subscription-wonderful';
    }

    if (userProfile.unsubscription_until === null) {
      return 'subscription-normal';
    }
    
    const remainingDays = getRemainingDays(userProfile.unsubscription_until);    
    if (remainingDays <= 3) {
      return 'subscription-danger';
    } else {
      return 'subscription-normal';
    }
  };

  const openMainPage = () => {
    if (location.pathname === '/') {
      window.location.reload();
    } else {
      window.location.href = '/';
    }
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

  return (
    <>
      <header className="header">
        <div className="container">
          <div className={`header-content header-content-light ${isMobile ? 'mobile' : ''}`}>
            
            <div className="header-content-left">
              {isMobile ? (
                <img 
                    src='/images/logo_light.png'
                    alt="Автократия" 
                    className="logo-image"
                    height="32px"
                    onClick={openMainPage}
                  />
              ) : (
                userProfile?.id_type && (
                  <a href={`${userProfile.link_partner}`} target='_blank' style={{height:"26px"}}>
                    <img 
                      src={`${imageBaseUrl}/partners/${userProfile.id_type}.svg`}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.style.display = 'none';
                      }}
                    />
                  </a>
                )
              )}
            </div>
            
            <div className="user-menu">
              {!isMobile && (
                <div 
                  className="subscription-info" 
                  onClick={handleSubscriptionClick}
                  style={{ cursor: shouldShowBuySubscription() || shouldShowPayment() ? 'pointer' : 'default' }}
                >
                  <Icon url={`/images/icons/${formatSubscriptionIcon(userProfile)}.svg`}/>
                  <span className={getSubscriptionClass(userProfile)}>
                    {formatSubscriptionText(userProfile)}
                  </span>
                </div>
              )}
                
              <div className="profile-dropdown-container" ref={profileDropdownRef}>
                <button className="header-button" onClick={toggleProfileDropdown}>
                  <img
                    src={`${imageBaseUrl}/users/${userProfile?.id}.png?v=${avatarVersion}`}
                    width="28px" height="28px" style={{borderRadius: "50px"}}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `/images/icons/profile_circle.svg`;
                    }}
                  />
                  <span className="button-text">{truncateName(userProfile?.name, 10)}</span>
                  <Icon url='/images/icons/arrow_down.svg' width="10px" height="5px"/>
                </button>
                
                <div className={`profile-dropdown ${isProfileDropdownOpen ? 'profile-dropdown-open' : ''}`}>
                  <div style={{margin:"10px"}}>
                    {user?.email_confirmation && 
                      <div className="profile-dropdown-item" onClick={openProfileModal}>
                        <Icon url='/images/icons/profile_menu.svg' width="15px"/>
                        <span>Мой профиль</span>
                      </div>
                    }

                    {(shouldShowBuySubscription() || shouldShowPayment()) &&
                      (<div className="profile-dropdown-item" onClick={openPaymentModal}>
                        <Icon url='/images/icons/payment_menu.svg' width="15px"/>
                        {shouldShowBuySubscription() && <span>Оформить подписку</span>}
                        {(!shouldShowBuySubscription() && shouldShowPayment()) && <span>Тариф и оплата</span>}
                      </div>)
                    }
                    
                    <div className="profile-dropdown-item" onClick={handleOpenSupportChat}>
                      <Icon url='/images/icons/chat_menu.svg' width="15px"/>
                      <span>Чат поддержки</span>
                    </div>
                    
                    {user?.email_confirmation && 
                      <div className="profile-dropdown-item" onClick={openFeedbackModal}>
                        <Icon url='/images/icons/feedback_menu.svg' width="15px"/>
                        <span>Обратная связь</span>
                      </div>
                    }
                    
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
        user={userProfile}
        onLogout={handleLogout}
      />
      
      <FeedbackModal 
        isOpen={isFeedbackModalOpen} 
        onClose={closeFeedbackModal}
        userId={userProfile?.id}
      />

      {shouldShowPayment() && (
        <PaymentModal 
          isOpen={isPaymentModalOpen}
          onClose={closePaymentModal}
        />
      )}
    </>
  );
};

export default HeaderUser;