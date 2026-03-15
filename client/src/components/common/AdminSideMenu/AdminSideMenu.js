import React, { useEffect } from 'react';
import { useNavigate, NavLink, useLocation } from 'react-router-dom';
import './AdminSideMenu.css';

const AdminSideMenu = () => {
    return (
        <div className='side-menu'>
            <img alt="Автократия" class="logo-admin" src='/images/logo_dark1.png' />

            <NavLink className='side-menu-button' to="/admin">Главная</NavLink>
            <NavLink className='side-menu-button' to="/admin/feedback">Обратная связь</NavLink>
            <NavLink className='side-menu-button' to="/admin/companies">Компании</NavLink>
        </div>  
    );
};

export default AdminSideMenu;