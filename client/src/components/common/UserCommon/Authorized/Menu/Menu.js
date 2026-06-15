import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import Icon from '../../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../../api/api';
import './Menu.css';

const Menu = ({ isCollapsed, toggleSidebar, isMobile, isMobileOpen, closeMobileMenu }) => {
    const location = useLocation();
    const [userAccess, setUserAccess] = useState([]);
    const [isLpr, setIsLpr] = useState(false);
    const [accessLoaded, setAccessLoaded] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isEmailConfirmed, setIsEmailConfirmed] = useState(false);

    // Загружаем доступы из localStorage при монтировании
    useEffect(() => {
        const loadUserAccess = async () => {
            setLoading(true);
            try {
                const token = localStorage.getItem('token');
                
                // Загружаем информацию о пользователе (включая подтверждение почты)
                const userResponse = await fetch(`${API_BASE_URL}/user/profile`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                const userData = await userResponse.json();
                if (userData.success) {
                    setIsEmailConfirmed(userData.user?.email_confirmation || false);
                    
                    // Проверяем, является ли пользователь LPR или эксперт
                    const hasLpr = userData.user?.positions?.some(position => 
                        position?.name === 'lpr' || position?.name === 'expert'
                    );
                    setIsLpr(hasLpr);
                }
                
                // Загружаем права доступа
                const accessResponse = await fetch(`${API_BASE_URL}/user/access`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const accessData = await accessResponse.json();
                if (accessData.success) {
                    setUserAccess(accessData.access);
                }
            } catch (error) {
                console.error('Ошибка загрузки прав доступа:', error);
            } finally {
                setAccessLoaded(true);
                setLoading(false);
            }
        };

        loadUserAccess();
    }, []);

    // Функция для проверки доступа к странице
    const hasAccessToPage = (pageId) => {
        // LPR имеют доступ ко всем страницам
        if (isLpr) return true;
        
        // Ищем доступ к конкретной странице
        const access = userAccess.find(item => item.id_page === pageId);
        // Если есть доступ на просмотр (1) или изменение (2)
        return access?.id_access === 1 || access?.id_access === 2;
    };

    // Функция для проверки доступа к Автократии
    const hasAccessToAvtokratiya = () => {
        // Автократия доступна только LPR
        return isLpr;
    };

    // Функции для проверки активного состояния
    const isTrainingActive = (path) => {
        return (path.includes('/course') || path.includes('/lesson') || path.includes('/additional-materials')) && !path.includes('/avtokratiya');
    };

    const isEmployeesActive = (path) => {
        return path.includes('/employee');
    };

    const isDiskActive = (path) => {
        return path.includes('/disk');
    };

    const isAvtokratiyaActive = (path) => {
        return path.includes('/avtokratiya');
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
        if (itemPath === '/avtokratiya' && isAvtokratiyaActive(currentPath)) {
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
        { path: '/', icon: 'main', label: 'Главная', pageId: null, requireLpr: false, requireEmailConfirmation: false }, // Главная доступна всем, даже без подтверждения почты
        { path: '/avtokratiya', icon: 'avtokratiya', label: 'Клуб для собственников', pageId: 3, requireLpr: false, requireEmailConfirmation: true },
        { path: '/courses', icon: 'education', label: isLpr ? 'Обучение сотрудников' : 'Обучение', pageId: null, requireLpr: false, requireEmailConfirmation: true },
        { path: '/employees', icon: 'employees', label: 'Сотрудники', pageId: 2, requireLpr: false, requireEmailConfirmation: true },
        { path: '/disk', icon: 'disk', label: 'Документы', pageId: 1, requireLpr: false, requireEmailConfirmation: true },
    ];

    // Фильтруем пункты меню по доступам и подтверждению почты (только после загрузки)
    const visibleMenuItems = accessLoaded 
        ? menuItems.filter(item => {
            // Главная всегда видна, даже без подтверждения почты
            if (item.path === '/') return true;
            
            // Проверка на подтверждение почты для остальных пунктов
            if (item.requireEmailConfirmation && !isEmailConfirmed) {
                return false;
            }
            
            // Проверка на LPR для Автократии
            if (item.requireLpr) {
                return hasAccessToAvtokratiya();
            }
            
            // Проверяем доступ к странице
            if (item.pageId !== null) {
                return hasAccessToPage(item.pageId);
            }
            
            return true;
        })
        : []; // Пока доступы не загружены, показываем пустой массив (ничего не показываем)

    const handleLinkClick = () => {
        if (isMobile) {
            closeMobileMenu();
        }
    };

    if (loading) {
        return (
            <div className={`sidebar 
                ${isCollapsed ? 'collapsed' : ''} 
                ${isMobile ? 'mobile' : ''} 
                ${isMobileOpen ? 'mobile-open' : ''}
            `}>
                {!isMobile && (
                    <div className="sidebar-header">
                        {!isCollapsed && <img onClick={openMainPage} src="/images/logo_light.png" alt="Академия Автократии" height={32}/>}
                        {isCollapsed && <img onClick={openMainPage} src="/images/logo_mini_light.svg" alt="Академия Автократии" height={32}/>}
                        <button className="sidebar-toggle" onClick={toggleSidebar}>
                            <Icon url='/images/icons/sidebar.svg' width="36px" height="36px"/>
                        </button>
                    </div>
                )}
                <nav className="sidebar-nav">
                    <div style={{marginTop:"15px"}}>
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
                    {!isCollapsed && <img onClick={openMainPage} src="/images/logo_light.png" alt="Автократия" height="32px" />}
                    {isCollapsed && <img onClick={openMainPage} src="/images/logo_mini_light.svg" alt="Автократия" height="32px" />}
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
                {/* <div style={{padding: "0px 30px 10px 30px"}}>
                    <div className="type-toggle">
                        <button 
                            type="button"
                            className='toggle-option active'
                            style={{lineHeight:"10px"}}
                        >
                            <Icon url='/images/icons/sun.svg'></Icon>
                        </button>
                        <button 
                            type="button"
                            className='toggle-option'
                            style={{lineHeight:"10px"}}
                        >
                            <Icon url='/images/icons/moon.svg'></Icon>
                        </button>
                    </div>
                </div>
                {!isCollapsed &&
                    <div className='tg-buttons-actions'>
                        <button className='button button-normal button-white'>
                            <Icon url='/images/icons/tg_primary.svg'></Icon>
                            Чат
                        </button>
                        <button className='button button-normal button-primary-gradient'>
                            <Icon url='/images/icons/tg_white.svg'></Icon>
                            Канал
                        </button>
                    </div>
                } */}
            </nav>
        </div>
    );
};

export default Menu;