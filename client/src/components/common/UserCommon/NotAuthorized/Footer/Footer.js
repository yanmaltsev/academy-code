import './Footer.css';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="footer">
        <div className="container-unauthorized">
            <div className='footer-top'>
                <div className='footer-left'>
                    <img src='/images/logo_dark1.png' />
                    <p>Обучение для владельцев СТО и магазинов запчастей</p>
                </div>
                <div className='footer-links'>
                    <a href="#block6">Курсы</a>
                    <a href="#block3">Что внутри?</a>
                    <a href="#block4">О нас</a>
                    <a href="#block8">Отзывы</a>
                    <a href="#block9">Стоимость</a>
                    <a href="#block10">FAQ</a>
                </div>
                <div className='footer-right'>
                    <p>Поддержка в Telegram</p>
                    <a href="https://t.me/asist_volkov" target='_blank' rel='nofollow'>@asist_volkov</a>
                </div>
            </div>
            <div className='footer-middle-line'></div>
            <div className='footer-bottom'>
                <div className='footer-rekv'>
                    Реквизиты: ИП ВОЛКОВ КОНСТАНТИН ГЕННАДЬЕВИЧ;<br />
                    ИНН 591606625860; ОГРН 323595800032733
                </div>
                <div className='footer-bottom-links'>
                    <Link to="/terms" onClick={() => window.scrollTo(0, 0)}>Обработка персональных данных</Link>
                    <Link to="/privacy" onClick={() => window.scrollTo(0, 0)}>Согласие на обработку данных</Link>
                    <Link to="/offer" onClick={() => window.scrollTo(0, 0)}>Публичная оферта</Link>
                </div>
            </div> 
        </div>
    </footer>
  );
};

export default Footer;