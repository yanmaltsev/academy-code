import React from 'react';
import { useNavigate } from 'react-router-dom';
import AuthModal from '../components/Modal/AcademyAvtokratiya/AuthModal/AuthModal';
import './JoinCommunityPage.css';
import Icon from '../components/UI/Icon/Icon';

const JoinCommunityPage = () => {
  document.title = `Академия Автократии`;
  const navigate = useNavigate();
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState(false);
  const [isSubscriptionActive, setIsSubscriptionActive] = React.useState(true);

  // Проверяем параметры URL для определения статуса подписки
  React.useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const subscriptionStatus = urlParams.get('subscription');
    if (subscriptionStatus === 'expired') {
      setIsSubscriptionActive(false);
    }
  }, []);

  const openAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const handleLoginSuccess = () => {
    closeAuthModal();
    navigate('/');
  };

  const handleOpenBot = () => {
    // ссылка на Telegram бота
    window.open('https://t.me/avtokratiya_club_bot', '_blank');
  };

  return (
    <div className="join-community-page">
      <div className="container-unauthorized">
        <div className="join-community-content">
          <h1 className="join-community-title">
            {isSubscriptionActive ? (
                <>Вступить в <span className="join-community-title-highlighting">сообщество</span></>
            ) : (
                <>Подписка <br></br><span className="join-community-title-highlighting">не активна</span></>
            )}
          </h1>

          <p className="join-community-description">
            Доступ к «Академии Автократии» получают только участники сообщества. Оформите или продлите подписку через бота
          </p>

          <div className="join-community-buttons">
            <button className="button button-big button-primary-gradient" onClick={handleOpenBot}>
              Оформить в боте
            </button>
            <button className="button button-big button-transparent" onClick={openAuthModal}>
              У меня уже есть доступ
            </button>
          </div>
          
          <Icon className='icon-home' url={'/images/icons/play_square.svg'} />
          <Icon className='icon-home' url={'/images/icons/list_square.svg'} />
        </div>
      </div>
    {/* Модальное окно авторизации */}
    <AuthModal 
      isOpen={isAuthModalOpen} 
      onClose={closeAuthModal}
      onLoginSuccess={handleLoginSuccess}
    />
    </div>
  );
};

 export default JoinCommunityPage;