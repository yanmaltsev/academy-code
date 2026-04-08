import React, { useState, useEffect } from 'react';
import './FooterUser.css';
import Icon from '../../../../UI/Icon/Icon';
import { API_BASE_URL } from '../../../../../api/api';
import { Link, useLocation } from 'react-router-dom';

const FooterUser = () => {
    const location = useLocation();
    const [userAccess, setUserAccess] = useState([]);
    const [isLprOrDirector, setIsLprOrDirector] = useState(false);
    const [accessLoaded, setAccessLoaded] = useState(false);

    // Загружаем доступы из localStorage при монтировании
    useEffect(() => {
        const loadUserAccess = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/user/access`, {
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

    // Функция для проверки доступа к Автократии
    const hasAccessToAvtokratiya = () => {
        // Автократия доступна только LPR
        return isLprOrDirector;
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
        { path: '/', icon: 'main', label: 'Главная', pageId: null, requireLpr: false }, // Главная доступна всем
        { path: '/courses', icon: 'education', label: 'Обучение', pageId: null, requireLpr: false }, // Обучение доступно всем
        { path: '/avtokratiya', icon: 'avtokratiya', label: 'Автократия', pageId: 3, requireLpr: false },
        { path: '/disk', icon: 'disk', label: 'Диск', pageId: 1, requireLpr: false },
        { path: '/employees', icon: 'employees', label: 'Сотрудники', pageId: 2, requireLpr: false },
    ];

    // Фильтруем пункты меню по доступам
    const visibleMenuItems = accessLoaded 
        ? menuItems.filter(item => {
            // Проверка на LPR для Автократии
            if (item.requireLpr) {
                return hasAccessToAvtokratiya();
            }
            
            // Главная и Обучение всегда видны
            if (item.pageId === null) return true;
            
            // Проверяем доступ к странице
            return hasAccessToPage(item.pageId);
        })
        : menuItems; // Пока доступы не загружены, показываем все пункты

    // Пока доступы не загружены, показываем заглушку или ничего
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