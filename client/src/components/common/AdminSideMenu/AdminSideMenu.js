import React, { useEffect } from 'react';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import './AdminSideMenu.css';

const AdminSideMenu = () => {
    return (
        <div className="side-menu">
            <img alt="Автократия" className="logo-admin" src='/images/logo_dark1.png' />

            <NavLink className='side-menu-button' to="/admin">Главная</NavLink>
            <NavLink className='side-menu-button'>Баннер</NavLink>
            <NavLink className='side-menu-button' to="/admin/positions">Должности</NavLink>
            <NavLink className='side-menu-button' to="/admin/carBusiness">Типы автобизнеса</NavLink>
            <NavLink className='side-menu-button' to="/admin/materials">Материалы</NavLink>
            <NavLink className='side-menu-button' to="/admin/companies">Компании</NavLink>
            <NavLink className='side-menu-button' to="/admin/feedback">Обратная связь</NavLink>          
            <NavLink className='side-menu-button' to="/admin/hashtags">Хэштеги</NavLink>
        </div>  
    );
};

export default AdminSideMenu;