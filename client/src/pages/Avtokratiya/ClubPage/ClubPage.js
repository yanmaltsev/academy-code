import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../../components/UI/Icon/Icon';
import BackNavigation from '../../../components/UI/BackNavigation/BackNavigation';
import DiscountsModal from '../../../components/Modal/Avtokratiya/DiscountsModal/DiscountsModal';
import AIPercentageModal from '../../../components/Modal/Avtokratiya/AIPercentageModal/AIPercentageModal';
import { API_BASE_URL } from '../../../api/api';
import './ClubPage.css';

const ClubPage = () => {
    const navigate = useNavigate();
    const [isDiscountsModalOpen, setIsDiscountsModalOpen] = useState(false);
    const [isAIPercentageModalOpen, setIsAIPercentageModalOpen] = useState(false);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    document.title = `Бонусы Автократии`;
    
    if (!userData || !token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token){
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
    }

    // Загрузка данных пользователя
    useEffect(() => {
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
                    setUser(data.user);
                }
            } catch (error) {
                console.error('Ошибка загрузки профиля:', error);
            } finally {
                setLoading(false);
            }
        };

        loadUserProfile();
    }, []);

    // Массив данных карточек с ссылками
    const clubCards = [
        {
            id: 1,
            title: 'Общий чат участников',
            icon: 'chat.svg',
            iconWidth: '168px',
            iconHeight: '133px',
            iconClass: 'icon-chat',
            url: user?.unlimited ? 'https://t.me/+t3XSeLjigmtiMTgy' : 'https://t.me/+nuhtkT0-xto4NGQy',
            type: 'telegram'
        },
        {
            id: 2,
            title: 'Скидки на каталоги по подбору автозапчастей',
            icon: 'epcinfo.svg',
            iconWidth: '161px',
            iconHeight: '60px',
            iconClass: 'icon-epcinfo',
            url: null,
            type: 'discounts'
        },
        {
            id: 3,
            title: 'Доступ к сервису ИИ-проценки с кэшбеком',
            icon: 'tadam.svg',
            iconWidth: '80px',
            iconHeight: '80px',
            iconClass: 'icon-tadam',
            url: null,
            type: 'ai_percentage'
        },
        {
            id: 4,
            title: 'Канал в Телеграме',
            icon: 'tg_chat.svg',
            iconWidth: '168px',
            iconHeight: '133px',
            iconClass: 'icon-tg-chat',
            url: user?.unlimited ? 'https://t.me/+CCZKGg06wlswZmEy' : 'https://t.me/+tQSnpmenaH8yYmFi',
            type: 'telegram'
        }
    ];

    const handleCardClick = (card) => {
        if (card.type === 'discounts') {
            setIsDiscountsModalOpen(true);
        } else if (card.type === 'ai_percentage') {
            setIsAIPercentageModalOpen(true);
        } else if (card.url) {
            // Проверка для карточек с id 1 и 4
            if ((card.id === 1 || card.id === 4) && user) {
                const needSync = (user.tg === null || user.tg === undefined || user.tg === '') && !user.unlimited;
                
                if (needSync) {
                    // Перенаправляем на привязку Telegram
                    const syncUrl = `https://t.me/avtokratiya_club_bot?start=sync_platform_${user.id}`;
                    window.open(syncUrl, '_blank', 'noopener,noreferrer');
                } else {
                    // Перенаправляем по обычной ссылке
                    window.open(card.url, '_blank', 'noopener,noreferrer');
                }
            } else {
                window.open(card.url, '_blank', 'noopener,noreferrer');
            }
        }
    };

    const handleBack = () => {
        navigate(`/avtokratiya`);
    };
    
    const closeDiscountsModal = () => {
        setIsDiscountsModalOpen(false);
    };

    const closeAIPercentageModal = () => {
        setIsAIPercentageModalOpen(false);
    };

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className='back-section' onClick={handleBack}>
                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                        <span className="back-navigation__text">Назад</span>
                    </div>
                    <div className='header-top'>
                        <div className="header-left">
                            <Icon url='/images/icons/suitcase.svg' width="48px" height="48px"/>
                            <h1 className="h1">Бонусы</h1>
                        </div>
                    </div>
                </div>
                <div className='avtokratiya-club-card-grid'>
                    {clubCards.map((card) => (
                        <div 
                            key={card.id} 
                            className='avtokratiya-club-card'
                            onClick={() => handleCardClick(card)}
                            style={{ cursor: 'pointer' }}
                        >
                            <span className='avtokratiya-club-card-title'>{card.title}</span>
                            <Icon 
                                url={`/images/icons/club_navigation/${card.icon}`} 
                                width={card.iconWidth} 
                                height={card.iconHeight}
                                className={`avtokratiya-club-card-icon ${card.iconClass}`}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {/* Модальное окно скидок */}
            <DiscountsModal 
                isOpen={isDiscountsModalOpen}
                onClose={closeDiscountsModal}
            />

            {/* Модальное окно ИИ-проценки */}
            <AIPercentageModal 
                isOpen={isAIPercentageModalOpen}
                onClose={closeAIPercentageModal}
            />
        </div>
    );
};

export default ClubPage;