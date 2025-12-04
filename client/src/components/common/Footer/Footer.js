import React from 'react';
import './Footer.css';
import { Link } from 'react-router-dom';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          {/* Копирайт */}
          <div className="footer-left">
            <span className="copyright">
              © {currentYear} Автократия. Все права защищены.
            </span>
          </div>
          
          {/* Ссылки на документы */}
          <div className="footer-right">
            <Link to="/terms" className="footer-link">Пользовательское соглашение</Link>
            <Link to="/privacy" className="footer-link">Политика конфиденциальности</Link>
            <a href="#contacts" className="footer-link">Контакты</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;