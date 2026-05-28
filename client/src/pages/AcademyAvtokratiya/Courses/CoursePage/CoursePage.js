import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import './CoursePage.css';
import { API_BASE_URL } from '../../../../api/api';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import Icon from '../../../../components/UI/Icon/Icon';
import Metric from '../../../../components/UI/Metric/Metric';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import { getHoursText } from '../../../../utils/pluralize';

const CoursePage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { courseId } = useParams();
    const [course, setCourse] = useState(null);
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';
    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
    
    if (!userData || !token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token){
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
    }

    useEffect(() => {
        if (courseId) {
            loadCourseData(courseId);
        }
    }, [courseId]);


    const loadCourseData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            // Загружаем курс
            const courseResponse = await fetch(`${API_BASE_URL}/courses/${id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const courseData = await courseResponse.json();
            
            if (courseData.success) {
                setCourse(courseData.course);
                setLesson(courseData.current_lesson);
                if (isAvtokratiyaPage)
                    document.title = `${courseData.course.name} | Автократия`;
                else
                    document.title = `${courseData.course.name} | Академия Автократии`;
            } else {
                console.error('Ошибка загрузки курса:', courseData.message);
                document.title = `Академия Автократии`;
            }
        } catch (error) {
            console.error('Ошибка загрузки курса:', error);
            document.title = `Академия Автократии`;
        } finally {
            setLoading(false);
        }
    };

    // Возвращаемся к курсам
    const handleBack = () => {
        if (isAvtokratiyaPage)
            navigate(`/avtokratiya/courses`);
        else
            navigate(`/courses`);
    };

    // Страница с отчетами
    const handleReport = (courseId, e) => {
        if (e) e.stopPropagation();
        if (isAvtokratiyaPage)
            navigate(`/avtokratiya/course/${courseId}/report`);
        else
            navigate(`/course/${courseId}/report`);
    };

    // Открываем урок
    const handleLessonAction = (lesson) => {
        if (lesson.type === 3) {
            if (isAvtokratiyaPage)
                navigate(`/avtokratiya/course/${courseId}/test/${lesson.id}`);
            else   
                navigate(`/course/${courseId}/test/${lesson.id}`);
        } else {
            if (isAvtokratiyaPage)
                navigate(`/avtokratiya/course/${courseId}/lesson/${lesson.id}`);
            else
                navigate(`/course/${courseId}/lesson/${lesson.id}`);
        }
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка курса...</div>
                </div>
            </div>
        );
    }

    if (!course) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Курс не найден</div>
                </div>
            </div>
        );
    }

    const remainingHours = course.duration ? (Math.round((course.duration - (course.duration * course.earned_scores / course.total_scores)) * 10) / 10).toFixed(1) : 0;

    return (
        <div className="page">
            <div className="container">
                <div className='course-information-section'>
                    <div className='back-section' onClick={handleBack}>
                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                        <span className="back-navigation__text">Назад к Курсам</span>
                    </div>
                    <div className='course-description-section'>
                        <div className='course-description-left' style={{display: "flex"}}>
                            <div className='course-header' style={{display: "flex"}}>
                                <div className='course-name'>{course.name}</div>
                                <div className='course-info' style={{display: "flex"}}>
                                    <Metric 
                                        value={course.duration} 
                                        unit="hour" 
                                        iconUrl='/images/icons/time_video.svg'
                                    />
                                    <Metric 
                                        value={parseInt(course.lessons_count)} 
                                        unit="lesson" 
                                        iconUrl='/images/icons/video.svg'
                                    />
                                    <Metric 
                                        value={parseInt(course.year)} 
                                        unit="year" 
                                        iconUrl='/images/icons/calendar_gray.svg'
                                    />
                                </div>
                                <img 
                                    src={`${imageBaseUrl}/courses/${course.id}.png`}
                                    alt={course.name}
                                    className="course-image"
                                    onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = `${imageBaseUrl}/courses/default.png`;
                                    }}
                                />
                            </div>
                            <div className='course-description'>
                                {course.description}
                            </div>
                            <div className='course-actions' style={{display: "flex"}}>
                                <div className='course-progress' style={{display: "flex"}}>
                                    <ProgressBar 
                                        progress={course.total_scores > 0 ? Math.round(course.earned_scores*100/course.total_scores) : 0}
                                    />
                                    <div className='course-stats' style={{display: "flex"}}>
                                        <span>{course.total_scores > 0 ? Math.round(course.earned_scores*100/course.total_scores) : 0} %</span>
                                        <Icon url='/images/icons/point.svg' width="3px" height="3px"/>
                                        <span>ещё {remainingHours} {getHoursText(remainingHours)}</span>
                                    </div>
                                </div>
                                <div className='courses-buttons' style={{display: "flex"}}>
                                    <button className='button button-normal button-primary-gradient' onClick={() => handleLessonAction(lesson)}>
                                        <Icon 
                                            url={lesson?.number === 1 ? '/images/icons/play_white.svg' : '/images/icons/play_circle.svg'} 
                                            width={lesson?.number === 1 ? "20" : "28"}
                                            height={lesson?.number === 1 ? "20" : "28"}
                                        />
                                        {lesson?.number === 1 ? 'Начать' : 'Продолжить'}
                                    </button>
                                    <button className='button button-normal button-white' onClick={() => handleReport(courseId)}>
                                        <Icon url='/images/icons/report.svg' width="24" height="24"/>
                                        Отчет
                                    </button>
                                </div>
                            </div>
                        </div>
                        <div className='course-description-right' style={{display: "flex"}}>
                            <img 
                                src={`${imageBaseUrl}/courses/${course.id}.png`}
                                alt={course.name}
                                className="course-image"
                                onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = `${imageBaseUrl}/courses/default.png`;
                                }}
                            />

                            <div className='course-authors' style={{display: "flex"}}>
                                {course.authors && course.authors.length > 0 ? (
                                    course.authors.map((author, index) => (
                                        <div key={author.id} className='course-author' style={{display: "flex"}}>
                                            <div className='author-name'>{author.name}</div>
                                            {author.description && (
                                                <div className='author-description'>{author.description}</div>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <div className='course-author' style={{display: "flex"}}>
                                        <div className='author-name'>Автор не указан</div>
                                    </div>
                                )}
                            </div>
                            <div className='course-categories' style={{display: "flex"}}>
                                <span className='categories-title'>Категории</span>
                                <div className='categories-list' style={{display: "flex"}}>
                                {course.business_types && course.business_types.length > 0 ? (
                                    course.business_types.map((type, index) => (
                                    <span key={index} className='category-tag'>
                                        {type}
                                        {index < course.business_types.length - 1 && ' '}
                                    </span>
                                    ))
                                ) : (
                                    <span className='category-tag'>Нет категорий</span>
                                )}
                                </div>
                            </div>
                            <div className='course-tags' style={{display: "flex"}}>
                                <span className='tags-title'>Теги</span>
                                <div className='tags-list' style={{display: "flex"}}>
                                    {course.hashtags && course.hashtags.length > 0 ? (
                                        course.hashtags.map((tag, index) => (
                                        <span key={index} className='tags-tag'>
                                            {tag}
                                            {index < course.hashtags.length - 1 && ' '}
                                        </span>
                                        ))
                                    ) : (
                                        <span className='tags-tag'>Нет тегов</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CoursePage;