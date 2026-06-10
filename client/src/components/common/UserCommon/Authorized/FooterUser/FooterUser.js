import React, { useState, useEffect } from 'react';
import './FooterUser.css';
import Icon from '../../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../../api/api';
import { Link, useLocation } from 'react-router-dom';

const FooterUser = () => {
    const location = useLocation();
    const [userAccess, setUserAccess] = useState([]);
    const [isLpr, setIsLpr] = useState(false);
    const [accessLoaded, setAccessLoaded] = useState(false);
    const [isEmailConfirmed, setIsEmailConfirmed] = useState(false);

    // Загружаем доступы из localStorage при монтировании
    useEffect(() => {
        const loadUserAccess = async () => {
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
                    const hasLprOrDirector = userData.user?.positions?.some(position => 
                        position?.name === 'lpr' || position?.name === 'expert'
                    );
                    setIsLpr(hasLprOrDirector);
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

    // Массив пунктов меню с ID страниц
    const menuItems = [
        { path: '/', icon: 'main', label: 'Главная', pageId: null, requireLpr: false, requireEmailConfirmation: false }, // Главная доступна всем, даже без подтверждения почты
        { path: '/avtokratiya', icon: 'avtokratiya', label: 'Клуб', pageId: 3, requireLpr: false, requireEmailConfirmation: true },
        { path: '/courses', icon: 'education', label: 'Обучение', pageId: null, requireLpr: false, requireEmailConfirmation: true },
        { path: '/employees', icon: 'employees', label: 'Сотрудники', pageId: 2, requireLpr: false, requireEmailConfirmation: true },
        { path: '/disk', icon: 'disk', label: 'Документы', pageId: 1, requireLpr: false, requireEmailConfirmation: true },
    ];

    // Фильтруем пункты меню по доступам и подтверждению почты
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
        : []; // Пока доступы не загружены, показываем пустой массив

    // Пока доступы не загружены, показываем заглушку
    if (!accessLoaded) {
        return (
            <footer className="footer-navigation">
                <div className="footer-container-navigation">
                    <div className='footer-content-navigation'>
                    </div>
                </div>
            </footer>
        );
    }

    return (
        <footer className="footer-navigation">
            <div className="footer-container-navigation">
                <div className='footer-content-navigation'>
                    {visibleMenuItems.map(item => {
                        const isActive = checkIsActive(item.path);
                        const iconUrl = `/images/icons/${item.icon}${isActive ? '_black' : '_gray'}.svg`;

                        return (
                            <Link 
                                key={item.path}
                                to={item.path}
                                className={`footer-item-navigation ${isActive ? 'active' : ''}`}
                            >
                                <Icon url={iconUrl} width={21} height={21} />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            </div>
        </footer>
    );
};

export default FooterUser;