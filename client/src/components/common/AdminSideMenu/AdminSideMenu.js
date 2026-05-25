import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import './AdminSideMenu.css';

const materialLinks = [
    '/admin/materials',
    '/admin/courses',
    '/admin/lessons',
    '/admin/questions',
];

const isMaterialsSectionPath = (pathname) => materialLinks.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
);

const AdminSideMenu = () => {
    const { pathname } = useLocation();

    return (
        <div className="side-menu">
            <img alt="Автократия" className="logo-admin" src='/images/logo_dark1.png' />

            <NavLink end className='side-menu-button' to="/admin">Главная</NavLink>
            <NavLink className='side-menu-button' to="/admin/banner">Баннер</NavLink>
            <NavLink className='side-menu-button' to="/admin/positions">Должности</NavLink>
            <NavLink className='side-menu-button' to="/admin/carBusiness">Типы автобизнеса</NavLink>
            <NavLink to="/admin/courses" className={({ isActive }) => [
                    'side-menu-button',
                    isActive || isMaterialsSectionPath(pathname) ? 'active' : '',
                ] .filter(Boolean) .join(' ')
            }>
                Обучение сотрудников
            </NavLink>
            <NavLink className='side-menu-button' to="/admin/companies">Компании</NavLink>
            <NavLink className='side-menu-button' to="/admin/authors">Авторы</NavLink>
            <NavLink className='side-menu-button' to="/admin/feedback">Обратная связь</NavLink>          
            <NavLink className='side-menu-button' to="/admin/hashtags">Хэштеги</NavLink>
        </div>  
    );
};

export default AdminSideMenu;