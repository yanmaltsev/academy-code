import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import './LectureContent.css';
import { API_BASE_URL } from '../../api/api';
import Icon from '../UI/Icon/Icon';

const LectureContent = ({ lessonId }) => {
    const location = useLocation();
    const [lectures, setLectures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasAccess, setHasAccess] = useState(true);

    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');

    useEffect(() => {
        loadLectures();
    }, []);

    useEffect(() => {
        const handleRefresh = () => {
            loadLectures();
        };
        
        window.addEventListener('refreshCourseContent', handleRefresh);
        
        return () => {
            window.removeEventListener('refreshCourseContent', handleRefresh);
        };
    }, []);

    const loadLectures = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!lessonId) {
                console.error('lessonId не определен');
                return;
            }
            
            const url = `${API_BASE_URL}/lessons/lectures/${lessonId}`;
            
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.success) {
                setLectures(data.lectures || []);
                setHasAccess(data.has_access);
            }
        } catch (error) {
            console.error('Ошибка загрузки лекций:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLectureClick = (lecture) => {
        if (lecture.disabled) {
            alert('Этот урок доступен только по подписке. Оформите подписку для полного доступа.');
            return;
        }

        window.location.href = `/avtokratiya/lectures/${lecture.id}`;
    };

    const isLectureActive = (lecture) => {
        return lecture.id == lessonId;
    };

    if (loading) {
        return (
            <div className="course-content-menu">
                <div className="loading">Загрузка...</div>
            </div>
        );
    }

    return (
        <div className="course-content-menu">
            <div className="course-lessons-list">
                {lectures.map((lecture, index) => (
                    <div 
                        key={lecture.id} 
                        className={`course-lesson-item ${isLectureActive(lecture) ? 'active-lesson' : ''} ${lecture.disabled ? 'disabled-lesson' : ''}`} 
                        onClick={() => handleLectureClick(lecture)}
                    >
                        <div className="course-lesson-left" style={{display: "flex"}}>
                            <Icon 
                                url={isLectureActive(lecture) ? '/images/icons/lesson_video_yellow.svg' : '/images/icons/lesson_video.svg'}
                                width="32" 
                                height="32"
                            />
                            <div className="course-lesson-info">
                                <span>Часть {index+1}</span>
                                <div className="course-lesson-details" style={{display: "flex"}}>
                                    {lecture.author && (
                                        <>
                                            <span>{lecture.author}</span>
                                            <Icon url='/images/icons/point.svg' width={3} height={3}/>
                                        </>
                                    )}
                                    {lecture.duration && (
                                        <span>{formatDuration(lecture.duration)}</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="course-lesson-right">
                            {lecture.completed && (
                                <Icon url='/images/icons/check_mark.svg' width={36} height={36}/>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// Функция для форматирования продолжительности
const formatDuration = (duration) => {
    if (!duration) return '';
    try {
        const hours = duration.hours || 0;
        const minutes = duration.minutes || 0;
        const seconds = duration.seconds || 0;
        
        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        } else {
            return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    } catch (error) {
        return '';
    }
};

export default LectureContent;