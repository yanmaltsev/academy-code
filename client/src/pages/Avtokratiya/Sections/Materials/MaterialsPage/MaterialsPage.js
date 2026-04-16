import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../../../../../components/UI/Icon/Icon';
import BackNavigation from '../../../../../components/UI/BackNavigation/BackNavigation';
import MaterialsList from '../../../../../components/MaterialsList/MaterialsList';

const MaterialsPage = () => {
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
        
        if (path.includes('/fm')) {
            return 'fm';
        } else if (path.includes('/materials')) {
            return 'materials';
        } else if (path.includes('/books')) {
            return 'books';
        }
        
        return null;
    };

    // Конфигурация категорий
    const getCategoryConfig = () => {
        const category = getCategoryFromPath();
        
        switch(category) {
            case 'fm':
                return {
                    categoryId: '1',
                    categoryName: 'Автократия FM',
                    icon: '/images/icons/avtokratiya_sections/fm.svg',
                    title: 'Автократия FM',
                    basePath: '/avtokratiya/fm',
                    img: '/images/icons/fm_icon.svg'
                };
            case 'materials':
                return {
                    categoryId: '2',
                    categoryName: 'Полезные материалы',
                    icon: '/images/icons/avtokratiya_sections/materials.svg',
                    title: 'Полезные материалы',
                    basePath: '/avtokratiya/materials',
                    img: '/images/icons/material_icon.svg'
                };
            case 'books':
                return {
                    categoryId: '3',
                    categoryName: 'Саммари книг',
                    icon: '/images/icons/avtokratiya_sections/books.svg',
                    title: 'Саммари книг',
                    basePath: '/avtokratiya/books',
                    img: '/images/icons/book_icon.svg'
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

                <MaterialsList 
                    categoryId={config.categoryId}
                    categoryName={config.categoryName}
                    basePath={config.basePath}
                    icon={config.img}
                />
            </div>
        </div>
    );
};

export default MaterialsPage;