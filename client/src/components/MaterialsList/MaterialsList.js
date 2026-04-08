import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../../api/api';
import './MaterialsList.css';

const MaterialsList = ({ categoryId, categoryName, basePath }) => {
    const navigate = useNavigate();
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);

    // Функция склонения месяца
    const getMonthDeclension = (monthNumber) => {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return months[monthNumber];
    };

    // Функция форматирования даты
    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const day = date.getDate();
        const month = getMonthDeclension(date.getMonth());
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    };

    useEffect(() => {
        const loadMaterials = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                
                // Формируем URL с категорией
                let url = `${API_BASE_URL}/materials`;
                if (categoryId) {
                    url += `?category=${categoryId}`;
                }
                
                const response = await fetch(url, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                
                const data = await response.json();
                if (data.success) {
                    setMaterials(data.materials || []);
                } else {
                    setMaterials([]);
                }
            } catch (error) {
                console.error('Ошибка загрузки материалов:', error);
            } finally {
                setLoading(false);
            }
        };

        loadMaterials();
    }, [categoryId]);

    const handleCardClick = (materialId) => {
        navigate(`${basePath}/${materialId}`);
    };

    if (loading) {
        return (
            <div className="loading">
                <p>Загрузка материалов...</p>
            </div>
        );
    }

    if (materials.length === 0) {
        return (
            <div className="not-found">
                <p>Материалы не найдены</p>
            </div>
        );
    }

    return (
        <div className="materials-list">
            {materials.map((material) => (
                <div 
                    key={material.id} 
                    className="material-item"
                    onClick={() => handleCardClick(material.id)}
                >
                    <div className="material-item-action">
                        <div className="material-category">
                            {categoryName || 'Материал'}
                        </div>
                    </div>
                    <div className="material-name">{material.name}</div>
                    <div className="material-description">{material.description}</div>
                    <div className="material-item-info">
                        <div></div>
                        <div className="material-date">{formatDate(material.date)}</div>
                    </div>
                </div>
            ))}
        </div>
    );
};

export default MaterialsList;