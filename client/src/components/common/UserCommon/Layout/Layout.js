import React, { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Header from '../NotAuthorized/Header/Header';
import Menu from '../Authorized/Menu/Menu';
import HeaderUser from '../Authorized/HeaderUser/HeaderUser';
import FooterUser from '../Authorized/FooterUser/FooterUser';
import Footer from '../NotAuthorized/Footer/Footer';
import './Layout.css';
import Icon from '../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../api/api';

const Layout = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
  const [isEmailConfirmed, setIsEmailConfirmed] = useState(null);
  const [checkingEmail, setCheckingEmail] = useState(true);
  const location = useLocation();
  
  // Загружаем сохранённое состояние из localStorage
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    return saved === 'true';
  });

  // Список публичных маршрутов, доступных без подтверждения почты
  const publicRoutes = ['/', '/terms', '/privacy', '/join', '/confirm-email'];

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

  // Проверка подтверждения почты для авторизованных пользователей
  useEffect(() => {
    const checkEmailConfirmation = async () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      
      // Если пользователь не авторизован, не проверяем почту
      if (!token || !userData) {
        setCheckingEmail(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/user/profile`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();
        
        if (data.success) {
          const emailConfirmed = data.user?.email_confirmation || false;
          setIsEmailConfirmed(emailConfirmed);
          
          // Обновляем user в state, если информация о подтверждении почты изменилась
          if (data.user && JSON.stringify(data.user) !== JSON.stringify(user)) {
            setUser(data.user);
            localStorage.setItem('user', JSON.stringify(data.user));
          }
        } else {
          setIsEmailConfirmed(false);
        }
      } catch (error) {
        console.error('Ошибка проверки подтверждения почты:', error);
        setIsEmailConfirmed(false);
      } finally {
        setCheckingEmail(false);
      }
    };

    checkEmailConfirmation();
  }, []); // Пустой массив зависимостей, чтобы проверить только при монтировании

  const isAuthenticated = !!user;
  const isPublicRoute = publicRoutes.includes(location.pathname);
  
  // Проверяем, нужно ли делать редирект для авторизованных пользователей с неподтвержденной почтой
  const shouldRedirect = isAuthenticated && 
                        !checkingEmail && 
                        !isEmailConfirmed && 
                        !isPublicRoute;

  // Пока проверяем почту, ничего не показываем (избегаем мерцания)
  if (isAuthenticated && checkingEmail) {
    return null;
  }

  // Если нужно сделать редирект
  if (shouldRedirect) {
    return <Navigate to="/" replace />;
  }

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