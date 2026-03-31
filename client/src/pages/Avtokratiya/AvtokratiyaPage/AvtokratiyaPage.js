import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Icon from '../../../components/UI/Icon/Icon';
import './AvtokratiyaPage.css';

const AvtokratiyaPage = () => {
    const navigate = useNavigate();

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    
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

    const cardsData = [
        {
            id: 1,
            title: 'Автократия FM',
            count: 13,
            icon: 'fm',
        },
        {
            id: 2,
            title: 'Курсы',
            count: 12,
            icon: 'courses',
        },
        {
            id: 3,
            title: 'Мастер-классы',
            count: 15,
            icon: 'masterclass',
        },
        {
            id: 4,
            title: 'Прямые эфиры',
            count: 10,
            icon: 'live',
        },
        {
            id: 5,
            title: 'Разборы',
            count: 11,
            icon: 'analysis',
        },
        {
            id: 6,
            title: 'Полезные материалы',
            count: 24,
            icon: 'materials',
        },
        {
            id: 7,
            title: 'Саммари книг',
            count: 12,
            icon: 'books',
        },
        {
            id: 8,
            title: 'Лекции',
            count: 5,
            icon: 'lectures',
        }
    ];

    const handleCardClick = (card) => {
        navigate(`/avtokratiya/${card.icon}`);
    };

    const handleClubClick = () => {
        navigate('/avtokratiya/club');
    };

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