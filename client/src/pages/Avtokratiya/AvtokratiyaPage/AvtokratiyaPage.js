import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../../components/UI/Icon/Icon';
import { API_BASE_URL } from '../../../api/api';
import CustomTooltip from '../../../components/UI/CustomTooltip/CustomTooltip';
import './AvtokratiyaPage.css';

const AvtokratiyaPage = () => {
    const navigate = useNavigate();
    const [counts, setCounts] = useState({
        fm: 0,
        courses: 0,
        masterclass: 0,
        live: 0,
        analysis: 0,
        materials: 0,
        books: 0,
        lectures: 0
    });
    const [latestContent, setLatestContent] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingLatest, setLoadingLatest] = useState(true);
    const [userProfile, setUserProfile] = useState(null);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    document.title = `Автократия`;

    const baseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

    // Функция склонения месяца
    const getMonthDeclension = (monthNumber) => {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return months[monthNumber];
    };

    // Функция форматирования даты
    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const day = date.getDate();
        const month = getMonthDeclension(date.getMonth());
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    };
    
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

    const loadUserProfile = useCallback(async () => {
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
                setUserProfile(data.user);
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    }, []);

    useEffect(() => {
        loadCounts();
        loadLatestContent();
        loadUserProfile();
    }, []);

    const loadCounts = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/platform/avtokratiya/counts`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setCounts(data.counts);
            }
        } catch (error) {
            console.error('Ошибка загрузки количества материалов:', error);
        } finally {
            setLoading(false);
        }
    };

    const hasAccess = useCallback(() => {
        let hasSubscriptionAccess = false;
        
        if (userProfile) {
            // Если unlimited = true, доступ есть
            if (userProfile.unlimited === true) {
                hasSubscriptionAccess = true;
            }
            // Если есть дата подписки и она не просрочена
            else if (userProfile.date_unsubscription) {
                const unsubscriptionDate = new Date(userProfile.date_unsubscription);
                const currentDate = new Date();
                // Если дата подписки больше или равна текущей дате
                if (unsubscriptionDate >= currentDate) {
                    hasSubscriptionAccess = true;
                }
            }
        }
        
        // Доступ на редактирование есть только если есть права И есть доступ по подписке
        return hasSubscriptionAccess;
    }, [userProfile]);

    const loadLatestContent = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/platform/avtokratiya/latest`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setLatestContent(data.content);
            }
        } catch (error) {
            console.error('Ошибка загрузки последних материалов:', error);
        } finally {
            setLoadingLatest(false);
        }
    };

    const cardsData = [
        {
            id: 1,
            title: 'Автократия FM',
            count: counts.fm,
            icon: 'fm',
            path: 'fm'
        },
        {
            id: 2,
            title: 'Курсы',
            count: counts.courses,
            icon: 'courses',
            path: 'courses'
        },
        {
            id: 3,
            title: 'Мастер-классы',
            count: counts.masterclass,
            icon: 'masterclass',
            path: 'masterclass'
        },
        {
            id: 4,
            title: 'Прямые эфиры',
            count: counts.live,
            icon: 'live',
            path: 'live'
        },
        {
            id: 5,
            title: 'Разборы',
            count: counts.analysis,
            icon: 'analysis',
            path: 'analysis'
        },
        {
            id: 6,
            title: 'Материалы',
            count: counts.materials,
            icon: 'materials',
            path: 'materials'
        },
        {
            id: 7,
            title: 'Саммари книг',
            count: counts.books,
            icon: 'books',
            path: 'books'
        },
        {
            id: 8,
            title: 'Лекции',
            count: counts.lectures,
            icon: 'lectures',
            path: 'lectures'
        }
    ];

    const handleCardClick = (card) => {
        navigate(`/avtokratiya/${card.path}`);
    };

    const handleClubClick = () => {
        navigate('/avtokratiya/club');
    };

    // Функция проверки: является ли урок новым (дата не старше 10 дней)
    const isLessonNew = (dateString) => {
        if (!dateString) return false;
        
        const lessonDate = new Date(dateString);
        const currentDate = new Date();
        
        // Обнуляем время для корректного сравнения только по датам
        lessonDate.setHours(0, 0, 0, 0);
        currentDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate - lessonDate;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        // Если разница в днях от 0 до 10 включительно — показываем метку "Новое"
        return diffDays >= 0 && diffDays <= 14;
    };

    const handleContentClick = (item) => {
        switch (item.category_name) {
            case 'Мастер-класс':
                navigate(`/avtokratiya/masterclass/${item.id}`);
                break;
            case 'Прямой эфир':
                navigate(`/avtokratiya/live/${item.id}`);
                break;
            case 'Разбор':
                navigate(`/avtokratiya/analysis/${item.id}`);
                break;
            case 'Лекция':
                navigate(`/avtokratiya/lectures/${item.id}`);
                break;
            case 'Материалы':
                navigate(`/avtokratiya/materials/${item.id}`);
                break;
            case 'Саммари книг':
                navigate(`/avtokratiya/books/${item.id}`);
                break;
            case 'Автократия FM':
                navigate(`/avtokratiya/fm/${item.id}`);
                break;
            }
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className='header-top'>
                        <div className="header-left">
                            <Icon url='/images/icons/suitcase.svg' width="48px" height="48px"/>
                            <h1 className="h1">Автократия</h1>
                        </div>
                        <div className='header-right'>
                            <CustomTooltip 
                                text={!hasAccess() ? 'Доступно при активной подписке' : ''} 
                                position='bottom' 
                                width='100%'
                            >
                                <button 
                                    className='button button-normal button-primary-gradient' 
                                    onClick={handleClubClick}
                                    disabled={!hasAccess()}
                                >
                                    <Icon url='/images/icons/club_person.svg' width={24} height={24}/>
                                    Бонусы
                                </button>
                            </CustomTooltip>
                        </div>
                    </div>
                </div>

                <div className='avtokratiya-card-grid'>
                    {cardsData.map((card) => (
                        <div 
                            key={card.id} 
                            className='avtokratiya-card'
                            onClick={() => handleCardClick(card)}
                        >
                            <span className='avtokratiya-card-count'>{card.count}</span>
                            <span className='avtokratiya-card-title'>{card.title}</span>

                            <Icon 
                                url={`/images/icons/avtokratiya_navigation/${card.icon}.svg`} 
                                width="75px" 
                                height="75px"
                                className="avtokratiya-card-icon"
                            />
                        </div>
                    ))}
                </div>

                <div className="latest-content-section">
                    {loadingLatest ? (
                        <div className="loading">Загрузка материалов...</div>
                        ) : (
                            <div className="lessons-list materials-list">
                                {latestContent.map((item, index) => (
                                    <div 
                                        key={`${item.type}-${item.id}-${index}`}
                                        className={item.type === 'material' ? "material-item" : "lesson-item"}
                                        onClick={() => handleContentClick(item)}
                                    >
                                        {item.type === 'lesson' && 
                                            <div className="lesson-image-container">
                                                {isLessonNew(item.date) && (
                                                    <div className="lesson-new">Новое</div>
                                                )}
                                                <img 
                                                    src={`${baseUrl}/lessons/${item.id}.png `}
                                                    alt={item.name}
                                                    className="lesson-image"
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                    }}
                                                />
                                            </div>
                                        }
                                        {item.type === 'material' && (
                                            <div className="material-image-container">
                                                {(() => {
                                                    switch(item.category_name) {
                                                        case 'Автократия FM':
                                                            return <Icon url='/images/icons/fm_icon.svg' width={60} height={60}/>;
                                                        case 'Материалы':
                                                            return <Icon url='/images/icons/material_icon.svg' width={60} height={60}/>;
                                                        case 'Саммари книг':
                                                            return <Icon url='/images/icons/book_icon.svg' width={60} height={60}/>;
                                                    }
                                                })()}
                                            </div>
                                        )}
                                        <div className={item.type === 'material' ? "material-item-information" : "lesson-item-information"}>
                                            <div className={item.type === 'material' ? "material-item-action" : "lesson-item-action"}>
                                                <div className={item.type === 'material' ? "material-category" : "lesson-category"}>
                                                    {item.category_name}
                                                </div>
                                            </div>
                                            <div className={item.type === 'material' ? "material-name" : "lesson-name"}>{item.name}</div>
                                            <div className={item.type === 'material' ? "material-description" : "lesson-description"}>{item.description}</div>
                                            <div className={item.type === 'material' ? "material-item-info" : "lesson-item-info"}>
                                                <div className={item.type === 'material' ? "material-tags" : "lesson-tags"}>
                                                    {item.hashtags && item.hashtags
                                                        .filter(tag => tag && tag.trim && tag.trim() !== '')
                                                        .map((tag, index) => (
                                                            <div key={index} className={item.type === 'material' ? "material-tag" : "lesson-tag"}>
                                                                {typeof tag === 'string' ? tag : tag.name}
                                                            </div>
                                                        ))
                                                    }
                                                </div>
                                                <div className={item.type === 'material' ? "material-date" : "lesson-date"}>{formatDate(item.date)}</div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )
                    }
                </div>
            </div>
        </div>
    );
};

export default AvtokratiyaPage;