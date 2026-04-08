import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../../components/UI/Icon/Icon';
import { API_BASE_URL } from '../../../api/api';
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
    const [loading, setLoading] = useState(true);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    document.title = `Автократия`;
    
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

    useEffect(() => {
        loadCounts();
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
            title: 'Полезные материалы',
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
                            <button className='button button-normal button-primary-gradient' onClick={handleClubClick}>
                                <Icon url='/images/icons/club_person.svg' width={24} height={24}/>
                                Клуб
                            </button>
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
            </div>
        </div>
    );
};

export default AvtokratiyaPage;