import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import './AdminHeader.css';

const AdminHeader = () => {
    const location = useLocation();
    const pathname = location.pathname;
    const materialsLinks = (
        <div className='grouped-admin-links'>
            <NavLink to="/admin/courses">Курсы</NavLink>
            |
            <NavLink to="/admin/lessons">Уроки</NavLink>
            |
            <NavLink to="/admin/questions">Вопросы</NavLink>
        </div>
    );

    const getTitle = (pathname) => {
        // Точные совпадения
        if (pathname === '/admin') return 'Главная';
        if (pathname === '/admin/feedback') return 'Обратная связь';
        if (pathname === '/admin/companies') return 'Компании';
        if (pathname === '/admin/authors') return 'Авторы';
        if (pathname === '/admin/positions') return 'Должности';
        if (pathname === '/admin/carBusiness') return 'Типы автобизнеса';
        if (pathname === '/admin/hashtags') return 'Хэштеги';
        if (pathname === '/admin/banner') return 'Баннеры';
        
        // Динамические пути
        if (pathname.startsWith('/admin/questions')) return materialsLinks;
        if (pathname.startsWith('/admin/courses')) return materialsLinks;
        if (pathname.startsWith('/admin/lessons')) return materialsLinks;
        
        // Дефолтное значение
        return 'Админ панель';
    };

    // Использование:
    const title = getTitle(location.pathname);

    return (
        <header className='admin-header'>
            {title}

            <div className='admin-header-right'>
                <div id="header-content"></div>

                <NavLink to="/">
                    <svg className='return-home bi bi-house' xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M8.707 1.5a1 1 0 0 0-1.414 0L.646 8.146a.5.5 0 0 0 .708.708L2 8.207V13.5A1.5 1.5 0 0 0 3.5 15h9a1.5 1.5 0 0 0 1.5-1.5V8.207l.646.647a.5.5 0 0 0 .708-.708L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293zM13 7.207V13.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V7.207l5-5z"/>
                    </svg>
                </NavLink>
            </div>
        </header>  
    );
};

export default AdminHeader;