import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../../../../../components/UI/Icon/Icon';
import BackNavigation from '../../../../../components/UI/BackNavigation/BackNavigation';
import LessonsList from '../../../../../components/LessonsList/LessonsList';

const LessonsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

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

    // Определяем категорию по текущему пути
    const getCategoryFromPath = () => {
        const path = location.pathname;
        
        if (path.includes('/masterclass')) {
            return 'masterclass';
        } else if (path.includes('/live')) {
            return 'live';
        } else if (path.includes('/analysis')) {
            return 'analysis';
        } else if (path.includes('/lectures')) {
            return 'lectures';
        }
        
        return null;
    };

    // Конфигурация категорий
    const getCategoryConfig = () => {
        const category = getCategoryFromPath();
        
        switch(category) {
            case 'masterclass':
                return {
                    categoryId: '2',
                    categoryName: 'Мастер-класс',
                    icon: '/images/icons/avtokratiya_sections/masterclass.svg',
                    title: 'Мастер-классы',
                    basePath: '/avtokratiya/masterclass'
                };
            case 'live':
                return {
                    categoryId: '3',
                    categoryName: 'Прямой эфир',
                    icon: '/images/icons/avtokratiya_sections/live.svg',
                    title: 'Прямые эфиры',
                    basePath: '/avtokratiya/live'
                };
            case 'analysis':
                return {
                    categoryId: '4',
                    categoryName: 'Разбор',
                    icon: '/images/icons/avtokratiya_sections/analysis.svg',
                    title: 'Разборы',
                    basePath: '/avtokratiya/analysis'
                };
            case 'lectures':
                return {
                    categoryId: '5',
                    categoryName: 'Лекция',
                    icon: '/images/icons/avtokratiya_sections/lectures.svg',
                    title: 'Лекции',
                    basePath: '/avtokratiya/lectures'
                };
        }
    };

    const config = getCategoryConfig();
    document.title = config.title + ' | Автократия';

    const handleBack = () => {
        navigate('/avtokratiya');
    };

    return (
        <div className="page">
            <div className="container">
                <BackNavigation 
                    text="Назад"
                    onClick={handleBack}
                />
                <div className="header-page">
                    <div className='header-top'>
                        <div className="header-left">
                            <Icon url={config.icon} width="42px" height="42px"/>
                            <h1 className="h1">{config.title}</h1>
                        </div>
                    </div>
                </div>

                <LessonsList 
                    categoryId={config.categoryId}
                    categoryName={config.categoryName}
                    basePath={config.basePath}
                />
            </div>
        </div>
    );
};

export default LessonsPage;