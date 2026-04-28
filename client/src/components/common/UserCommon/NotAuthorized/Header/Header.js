import React, {useState} from 'react';
import { useLocation } from 'react-router-dom';
import AuthModal from '../../../../Modal/AcademyAvtokratiya/AuthModal/AuthModal';
import RegisterModal from '../../../../Modal/AcademyAvtokratiya/RegisterModal/RegisterModal';
import './Header.css';

const Header = () => {
  const location = useLocation();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isPhoneMenuOpen, setIsPhoneMenuOpen] = useState(false);

  const isDarkPageNoUser = (location.pathname === '/' || location.pathname === '/join');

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

  const openRegisterModal = () => {
    setIsRegisterModalOpen(true);
  };

  const closeRegisterModal = () => {
    setIsRegisterModalOpen(false);
  };

  const handleSwitchToRegister = () => {
    closeAuthModal();
    openRegisterModal();
  };

  const handleSwitchToAuth = () => {
    closeRegisterModal();
    openAuthModal();
  };

  const handleLoginSuccess = (userData) => {
    closeAuthModal();
  };

  const handleRegisterSuccess = (userData) => {
    closeRegisterModal();
  };

  const togglePhoneMenu = () => {
    setIsPhoneMenuOpen((prev) => !prev);
  };

  return (
    <>
      <header className="header-unauthorized">
        <div className="container-unauthorized">
            <div className={`header-unauthorized-content ${isPhoneMenuOpen ? 'open' : ''} ${isDarkPageNoUser ? 'header-unauthorized-content-dark' : 'header-unauthorized-content-light'}`}>
                <img className='header-menu-button' src='/images/icons/header-button.svg' onClick={togglePhoneMenu} />

                {/* Логотип */}
                <img 
                    src={isDarkPageNoUser ? ("/images/logo_dark1.png") : ("/images/logo_light.png")}
                    alt="Автократия" 
                    className="logo-image"
                    onClick={openMainPage}
                />

                <div className='header-links'>
                    {/* <a>Курсы <img className='arrow-down' src='/images/icons/arrow-down-header.svg' /></a> */}
                    <a href="#block6">Курсы</a>
                    <a href="#block3">Что внутри?</a>
                    <a href="#block4">О нас</a>
                    <a href="#block8">Отзывы</a>
                    <a href="#block9">Стоимость</a>
                    <a href="#block10">FAQ</a>
                </div>
            
                <button className="button button-normal button-login" onClick={openAuthModal}>
                    <span className="button-text">Войти</span>
                    <svg className='svg-auth' xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z"/>
                    </svg>
                </button>
            </div>

            <div className={`phone-header-links ${isPhoneMenuOpen ? 'open' : ''}`}>
                <a href="#block6">Курсы</a>
                <a href="#block3">Что внутри?</a>
                <a href="#block4">О нас</a>
                <a href="#block8">Отзывы</a>
                <a href="#block9">Стоимость</a>
                <a href="#block10">FAQ</a>
            </div>
        </div>
      </header>
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
        onSwitchToRegister={handleSwitchToRegister}
      />
      <RegisterModal 
        isOpen={isRegisterModalOpen}
        onClose={closeRegisterModal}
        onRegisterSuccess={handleRegisterSuccess}
        onSwitchToAuth={handleSwitchToAuth}
      />
    </>
  );
};

export default Header;