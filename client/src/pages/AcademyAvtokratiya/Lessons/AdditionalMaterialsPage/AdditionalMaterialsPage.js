import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import './AdditionalMaterialsPage.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../../components/UI/Icon/Icon';
import CourseContent from '../../../../components/CourseContent/CourseContent';
import ContentMenuModal from '../../../../components/Modal/AcademyAvtokratiya/ContentMenuModal/ContentMenuModal';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';

const AdditionalMaterialsPage = () => {
    const navigate = useNavigate();
     const location = useLocation();
    const { courseId } = useParams();
    const [files, setFiles] = useState([]);
    const [courseName, setCourseName] = useState('');
    const [loading, setLoading] = useState(true);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
    const [errorMessage, setErrorMessage] = useState('');

    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');
    if (isAvtokratiyaPage)
        document.title = `Дополнительные материалы | Автократия`;
    else    
        document.title = `Дополнительные материалы | Академия Автократии`;

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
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
        const loadFiles = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/courses/${id}/additional-materials`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setFiles(data.materials || []);
                    setCourseName(data.courseName || '');
                } else {
                    console.error('Ошибка загрузки материалов:', data.message);
                    setErrorMessage(data.message);
                }
            } catch (error) {
                console.error('Ошибка загрузки материалов:', error);
            } finally {
                setLoading(false);
            }
        };
        
        if (courseId) {
            loadFiles(courseId);
        }
    }, [courseId]);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 1024);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleBack = () => {
        if (isAvtokratiyaPage)
            navigate(`/avtokratiya/course/${courseId}`);
        else    
            navigate(`/course/${courseId}`);
    };

    const handleOpenMenu = (e) => {
        e.stopPropagation();
        setIsMenuOpen(true);
    };

    const handleCloseMenu = () => {
        setIsMenuOpen(false);
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка урока...</div>
                </div>
            </div>
        );
    }

    if (files.length === 0) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">{errorMessage || "Дополнительные материалы не найдены"}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className='content-lesson-course'>
                    <div className='content-lesson'>
                        <div className='back-section' onClick={handleBack}>
                            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                            <span className="back-navigation__text">Назад</span>
                            <span>|</span>
                            <span className='extra_text'>{courseName}</span>
                            <div style={{marginLeft: "auto"}}>
                                {isMobile && (
                                    <div onClick={handleOpenMenu} style={{height: "40px"}}>
                                        <Icon className='burger' url='/images/icons/burger.svg' width={40} height={40}/>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className='additional-materials-title'>
                            <span>Доп.материалы к курсу<br></br>«{courseName}»</span>
                        </div>
                        <div className="lesson-files">
                        {files.map((file) => (
                            <div key={file.id} className="lesson-file-item" onClick={() => window.open(file.link, '_blank')}>
                                <div className='lesson-file-left'>
                                    <Icon 
                                        url='/images/icons/file.svg'
                                        width="40" 
                                        height="40"
                                    />
                                    <span className="lesson-file-name">
                                        Файл «{file.name}»
                                    </span> 
                                </div>
                                <div className='lesson-file-right'>
                                    <button 
                                        className="button button-normal button-white"
                                        style={{whiteSpace: "nowrap"}}
                                    >
                                        <Icon url='/images/icons/link_yellow.svg' width={15} height={15} />
                                        <span>Открыть файл</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                        </div>
                    </div>
                    <div className='content-course'>
                        <CourseContent courseId={courseId}/>
                    </div>
                </div>
            </div>
            <ContentMenuModal 
                isOpen={isMenuOpen}
                onClose={handleCloseMenu}
                courseId={courseId}
                courseName={courseName}
            />
        </div>
    );
};

export default AdditionalMaterialsPage;