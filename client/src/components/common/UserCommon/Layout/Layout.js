import React, { useState, useEffect } from 'react';
import Header from '../NotAuthorized/Header/Header';
import Menu from '../Authorized/Menu/Menu';
import HeaderUser from '../Authorized/HeaderUser/HeaderUser';
import FooterUser from '../Authorized/FooterUser/FooterUser';
import Footer from '../NotAuthorized/Footer/Footer';
import './Layout.css';
import Icon from '../../../UI/Icon/Icon';

const Layout = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  
  // Загружаем сохранённое состояние из localStorage
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });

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

  const toggleSidebar = () => {
    if (isMobile) {
      setIsMobileMenuOpen(!isMobileMenuOpen);
    } else {
      const newState = !isSidebarCollapsed;
      setIsSidebarCollapsed(newState);
      localStorage.setItem('sidebarCollapsed', newState); // Сохраняем
    }
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };
  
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

  const isAuthenticated = !!user;

  return (
    <div className={isAuthenticated ? "app-layout" : "layout"}>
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