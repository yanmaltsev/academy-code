import React from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/common/Layout/Layout';
import AuthModal from '../components/AuthModal/AuthModal';
import './JoinCommunityPage.css';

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
    <Layout>
      <div className="join-community-page">
        <div className="container">
          <div className="join-community-content">
            
            <div className="shield-icon-large">
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>

            <h1 className="join-community-title">
              {isSubscriptionActive ? 'Вступить в сообщество' : 'Подписка не активна'}
            </h1>

            <p className="join-community-description">
              Доступ к «Академии Автократии» получают только участники сообщества. Оформите или продлите подписку через бота.
            </p>

            <div className="join-community-buttons">
              <button className="button button-primary" onClick={handleOpenBot}>
                Оформить в боте
              </button>
              <button className="button button-white" onClick={openAuthModal}>
                У меня уже есть доступ
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Модальное окно авторизации */}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={closeAuthModal}
        onLoginSuccess={handleLoginSuccess}
      />
    </Layout>
  );
};

 export default JoinCommunityPage;