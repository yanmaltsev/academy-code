import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import Icon from '../../UI/Icon/Icon';
import './Menu.css';

const Menu = ({ isCollapsed, toggleSidebar, isMobile, isMobileOpen, closeMobileMenu }) => {
    const location = useLocation();
    const [userAccess, setUserAccess] = useState([]);
    const [isLprOrDirector, setIsLprOrDirector] = useState(false);
    const [accessLoaded, setAccessLoaded] = useState(false);

    // Загружаем доступы из localStorage при монтировании
    useEffect(() => {
        const loadUserAccess = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:5000/api/user/access', {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const data = await response.json();
                if (data.success) {
                    setUserAccess(data.access);
                    
                    // Проверяем, является ли пользователь LPR или директором
                    const userData = localStorage.getItem('user');
                    if (userData) {
                        const user = JSON.parse(userData);
                        const hasLprOrDirector = user?.positions?.some(position => 
                            position?.name === 'lpr'
                        );
                        setIsLprOrDirector(hasLprOrDirector);
                    }
                }
            } catch (error) {
                console.error('Ошибка загрузки прав доступа:', error);
            } finally {
                setAccessLoaded(true);
            }
        };

        loadUserAccess();
    }, []);

    // Функция для проверки доступа к странице
    const hasAccessToPage = (pageId) => {
        // LPR и директор имеют доступ ко всем страницам
        if (isLprOrDirector) return true;
        
        // Ищем доступ к конкретной странице
        const access = userAccess.find(item => item.id_page === pageId);
        // Если есть доступ на просмотр (1) или изменение (2)
        return access?.id_access === 1 || access?.id_access === 2;
    };

    // Функции для проверки активного состояния
    const isTrainingActive = (path) => {
        return path.includes('/course') || path.includes('/lesson');
    };

    const isEmployeesActive = (path) => {
        return path.includes('/employee');
    };

    const isDiskActive = (path) => {
        return path.includes('/disk');
    };

    const checkIsActive = (itemPath) => {
        const currentPath = location.pathname;
        
        if (itemPath === '/courses' && isTrainingActive(currentPath)) {
            return true;
        }
        if (itemPath === '/employees' && isEmployeesActive(currentPath)) {
            return true;
        }
        if (itemPath === '/disk' && isDiskActive(currentPath)) {
            return true;
        }
        
        return currentPath === itemPath;
    };

    const openMainPage = () => {
        if (location.pathname === '/') {
            window.location.reload();
        } else {
            window.location.href = '/';
        }
    };

    // Массив пунктов меню с ID страниц
    const menuItems = [
        { path: '/', icon: 'main', label: 'Главная', pageId: null }, // Главная доступна всем
        { path: '/courses', icon: 'education', label: 'Обучение', pageId: null }, // Обучение доступно всем
        { path: '/disk', icon: 'disk', label: 'Диск', pageId: 1 },
        { path: '/employees', icon: 'employees', label: 'Сотрудники', pageId: 2 },
    ];

    // Фильтруем пункты меню по доступам
    const visibleMenuItems = accessLoaded 
        ? menuItems.filter(item => {
            // Главная и Обучение всегда видны
            if (item.pageId === null) return true;
            // Проверяем доступ к странице
            return hasAccessToPage(item.pageId);
        })
        : menuItems; // Пока доступы не загружены, показываем все пункты

    const handleLinkClick = () => {
        if (isMobile) {
            closeMobileMenu();
        }
    };

    // Пока доступы не загружены, показываем заглушку
    if (!accessLoaded) {
        return (
            <div className={`sidebar 
                ${isCollapsed ? 'collapsed' : ''} 
                ${isMobile ? 'mobile' : ''} 
                ${isMobileOpen ? 'mobile-open' : ''}
            `}>
                {!isMobile && (
                    <div className="sidebar-header">
                        {!isCollapsed && <img onClick={openMainPage} src="/images/logo_light.png" alt="Автократия" height="32px"/>}
                        {isCollapsed && <img onClick={openMainPage} src="/images/logo_mini_light.svg" alt="Автократия" height="32px"/>}
                        <button className="sidebar-toggle" onClick={toggleSidebar}>
                            <Icon url='/images/icons/sidebar.svg' width="36px" height="36px"/>
                        </button>
                    </div>
                )}
                <nav className="sidebar-nav">
                    <div style={{marginTop:"15px"}}>
                        {/* Показываем все пункты или загрузку */}
                        <div className="loading-menu">Загрузка...</div>
                    </div>
                </nav>
            </div>
        );
    }

    return (
        <div className={`sidebar 
            ${isCollapsed ? 'collapsed' : ''} 
            ${isMobile ? 'mobile' : ''} 
            ${isMobileOpen ? 'mobile-open' : ''}
        `}>
            {!isMobile && (
                <div className="sidebar-header">
                    {!isCollapsed && <img onClick={openMainPage} src="/images/logo_light.png" alt="Автократия" height="32px"/>}
                    {isCollapsed && <img onClick={openMainPage} src="/images/logo_mini_light.svg" alt="Автократия" height="32px"/>}
                    <button className="sidebar-toggle" onClick={toggleSidebar}>
                        <Icon url='/images/icons/sidebar.svg' width="36px" height="36px"/>
                    </button>
                </div>
            )}

            <nav className="sidebar-nav">
                <div style={{marginTop:"15px"}}>
                    {visibleMenuItems.map(item => {
                        const isActive = checkIsActive(item.path);

                        return (
                            <NavLink 
                                key={item.path}
                                to={item.path}
                                className={`nav-item ${isActive ? 'active' : ''}`}
                                onClick={handleLinkClick}
                            >
                                <Icon 
                                    url={`/images/icons/${item.icon}${isActive ? '_yellow' : ''}.svg`}
                                    width="44px"
                                    height="44px"
                                />
                                {(!isCollapsed || isMobile) && <span className="nav-label">{item.label}</span>}
                            </NavLink>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
};

export default Menu;