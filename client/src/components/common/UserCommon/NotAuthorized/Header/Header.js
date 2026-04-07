import React, {useState} from 'react';
import { useLocation } from 'react-router-dom';
import AuthModal from '../../../../Modal/AcademyAvtokratiya/AuthModal/AuthModal';
import Icon from '../../../../UI/Icon/Icon';
import './Header.css';

const Header = () => {
  const location = useLocation();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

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

  const handleLoginSuccess = (userData) => {
    closeAuthModal();
  };

  return (
    <>
      <header className="header-unauthorized">
        <div className="container-unauthorized">
          <div className={`header-unauthorized-content ${isDarkPageNoUser ? 'header-unauthorized-content-dark' : 'header-unauthorized-content-light'}`}>
            {/* Логотип */}
            <img 
              src={isDarkPageNoUser ? ("/images/logo_dark1.png") : ("/images/logo_light.png")}
              alt="Автократия" 
              className="logo-image"
              onClick={openMainPage}
            />
          
            <button className="button button-normal button-primary" onClick={openAuthModal}>
                <Icon url='/images/icons/profile.svg'/>
                <span className="button-text">Войти</span>
            </button>
          </div>
        </div>
      </header>
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
      />
    </>
  );
};

export default Header;