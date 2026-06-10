import React, { useState, useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';

const ProtectedRoute = ({ children, pageId, fallbackPath = '/' }) => {
    const [accessChecked, setAccessChecked] = useState(false);
    const [hasAccess, setHasAccess] = useState(false);
    const checkPerformed = useRef(false);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    const checkUserPositions = () => {
        try {
            const user = JSON.parse(userData);
            const hasLprOrDirector = user?.positions?.some(position => 
                position?.name === 'lpr' || position?.name === 'expert'
            );
            return hasLprOrDirector;
        } catch (error) {
            console.error('Ошибка проверки должностей:', error);
            return false;
        }
    };

    useEffect(() => {
        // Предотвращаем повторную проверку
        if (checkPerformed.current) return;
        
        const checkAccess = async () => {
            // Проверяем авторизацию
            if (!userData || !token) {
                setHasAccess(false);
                setAccessChecked(true);
                checkPerformed.current = true;
                return;
            }

            // Проверяем токен
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const expiryDate = new Date(payload.exp * 1000);
                const currentDate = new Date();
                
                if (currentDate > expiryDate) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setHasAccess(false);
                    setAccessChecked(true);
                    checkPerformed.current = true;
                    return;
                }
            } catch (error) {
                console.error('Ошибка проверки токена:', error);
                setHasAccess(false);
                setAccessChecked(true);
                checkPerformed.current = true;
                return;
            }

            // Проверяем, является ли пользователь LPR
            const isLpr = checkUserPositions();
            if (isLpr) {
                setHasAccess(true);
                setAccessChecked(true);
                checkPerformed.current = true;
                return;
            }

            // Если не LPR, проверяем права доступа к странице
            try {
                const response = await fetch(`${API_BASE_URL}/user/access`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });

                const data = await response.json();
                if (data.success) {
                    const pageAccess = data.access.find(item => item.id_page === pageId);
                    const hasPageAccess = pageAccess?.id_access === 1 || pageAccess?.id_access === 2;
                    setHasAccess(hasPageAccess);
                } else {
                    setHasAccess(false);
                }
            } catch (error) {
                console.error('Ошибка загрузки прав доступа:', error);
                setHasAccess(false);
            } finally {
                setAccessChecked(true);
                checkPerformed.current = true;
            }
        };

        checkAccess();
    }, [pageId, userData, token]);

    if (!accessChecked) {
        return null;
    }

    if (!hasAccess) {
        return <Navigate to={fallbackPath} replace />;
    }

    return children;
};

export default ProtectedRoute;