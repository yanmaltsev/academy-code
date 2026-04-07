import React, { useState, useEffect} from 'react';
import './Footer.css';
import { Link, useLocation} from 'react-router-dom';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [user, setUser] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
    }
  }, []);

  const isDarkPageNoUser = (location.pathname === '/' || location.pathname === '/join') && !user;
  return (
    <footer className="footer">
      <div className="container-unauthorized">
        <div className={`footer-content ${isDarkPageNoUser ? 'footer-content-dark' : 'footer-content-light'}`}>
          {/* Копирайт */}
          <div className="footer-left">
            <span className="copyright">
              © {currentYear} Автократия. Все права защищены.
            </span>
          </div>
          
          {/* Ссылки на документы */}
          <div className="footer-right">
            <Link to="/terms" onClick={() => window.scrollTo(0, 0)} className={`footer-link ${isDarkPageNoUser ? 'footer-link-dark' : 'footer-link-light'}`}>Пользовательское соглашение</Link>
            <Link to="/privacy" onClick={() => window.scrollTo(0, 0)} className={`footer-link ${isDarkPageNoUser ? 'footer-link-dark' : 'footer-link-light'}`}>Политика конфиденциальности</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;