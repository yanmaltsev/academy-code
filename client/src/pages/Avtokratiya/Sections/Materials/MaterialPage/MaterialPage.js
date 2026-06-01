import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import Icon from '../../../../../components/UI/Icon/Icon';
import BackNavigation from '../../../../../components/UI/BackNavigation/BackNavigation';
import AudioPlayer from '../../../../../components/UI/AudioPlayer/AudioPlayer';
import BookViewer from '../../../../../components/UI/BookViewer/BookViewer';
import FullscreenBookModal from '../../../../../components/Modal/Avtokratiya/FullscreenBookModal/FullscreenBookModal';
import { API_BASE_URL } from '../../../../../api/api';
import './MaterialPage.css';

const MaterialPage = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const { materialId } = useParams();
    const [material, setMaterial] = useState(null);
    const [loading, setLoading] = useState(true);
    const [materialAudioUrl, setMaterialAudioUrl] = useState(null);
    const [materialLoading, setMaterialLoading] = useState(true);
    const [isBookFullscreen, setIsBookFullscreen] = useState(false);
    const [files, setFiles] = useState([]);
    const [errorMessage, setErrorMessage] = useState('');

    const baseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';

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
        const loadMaterial = async () => {
            try {
                setLoading(true);
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE_URL}/materials/${materialId}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setMaterial(data.material);
                    const files = data.files || [];
                    setFiles(files);
                    document.title = `${data.material.name} | Автократия`;
                    
                    // Проверяем категорию и загружаем аудио только для категорий 1 и 3
                    const categoryId = data.material.id_category;
                    if (categoryId === 1 || categoryId === 3) {
                        loadMaterialAudio();
                    } else {
                        setMaterialLoading(false);
                    }
                }
                else{
                    setErrorMessage(data.message);
                }
            } catch (error) {
                console.error('Ошибка загрузки материала:', error);
            } finally {
                setLoading(false);
            }
        };

        const loadMaterialAudio = async () => {
            setMaterialLoading(true);
            const audioUrl = await checkAudioFile(materialId);
            setMaterialAudioUrl(audioUrl);
            setMaterialLoading(false);
        };

        if (materialId) {
            loadMaterial();
        }
    }, [materialId]);

    const handleBack = () => {
        const currentPath = location.pathname;
        // Убираем последнюю часть пути (ID)
        const parentPath = currentPath.substring(0, currentPath.lastIndexOf('/'));
        navigate(parentPath);
    };

    const getMonthDeclension = (monthNumber) => {
        const months = [
            'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
        ];
        return months[monthNumber];
    };

    const formatDate = (dateString) => {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        const day = date.getDate();
        const month = getMonthDeclension(date.getMonth());
        const year = date.getFullYear();
        
        return `${day} ${month} ${year}`;
    };

    const checkAudioFile = async (materialId) => {
        const formats = ['ogg', 'mp3'];
        
        for (const format of formats) {
            const url = `${baseUrl}/audio/${materialId}.${format}`;
            try {
                const response = await fetch(url, { method: 'HEAD' });
                if (response.ok) {
                    return url;
                }
            } catch (error) {
                console.log(`${format} не найден`);
            }
        }
        return null;
    };

    const shouldShowAudioPlayer = () => {
        if (!material) return false;
        const categoryId = material.id_category;
        return materialAudioUrl && !materialLoading && (categoryId === 1 || categoryId === 3);
    };

    const shouldShowMedia = () => {
        if (!material) return false;
        const categoryId = material.id_category;
        return categoryId === 2;
    };

    const shouldShowBook = () => {
    if (!material) return false;
        return material.id_category === 3;
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка...</div>
                </div>
            </div>
        );
    }

    if (!material) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">{errorMessage || "Материал не найден"}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className='back-section' onClick={handleBack}>
                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                        <span className="back-navigation__text">Назад</span>
                    </div>
                    <div className='header-top'>
                        <div className="header-left">
                            <h1 className="h1">{material.name}</h1>
                        </div>
                    </div>
                    <div className='header-bottom' style={{fontSize:"14px",lineHeight:"20px",color:"#616263"}}>
                        {formatDate(material.date)}
                    </div>
                </div>

                <div className='material-info'>
                    {shouldShowBook() && (
                        <div className="material-book">
                            <BookViewer 
                                pdfUrl={`${baseUrl}/books/${material.id}.pdf`}
                                bookName={material.name}
                                onFullscreen={() => setIsBookFullscreen(true)}
                            />
                            <FullscreenBookModal 
                                pdfUrl={`${baseUrl}/books/${material.id}.pdf`}
                                bookName={material.name}
                                isOpen={isBookFullscreen}
                                onClose={() => setIsBookFullscreen(false)}
                            />
                        </div>
                    )}

                    {shouldShowAudioPlayer() && (
                        <AudioPlayer audioUrl={materialAudioUrl} />
                    )}

                    {shouldShowMedia() && (
                        <div className="material-media">
                            {/* Видео */}
                            {material?.link_video && (
                                <div className='material-video'>
                                    <iframe 
                                        src={`https://kinescope.io/embed/${material.link_video}`}
                                        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;"
                                        allowFullScreen
                                        style={{
                                            position: "absolute", 
                                            width: "100%", 
                                            height: "100%", 
                                            top: "0", 
                                            left: "0",
                                            borderWidth: "0px",
                                            borderRadius: "20px"
                                        }}
                                        title={material.name}
                                    />
                                </div>
                            )}

                            {/* Фото */}
                            <img 
                                src={`${baseUrl}/materials/${material.id}.png`}
                                alt={material.name}
                                className="material-image"
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                }}
                            />
                        </div>
                    )}

                    {files.length > 0 && (
                        <div className="material-files">
                            {files.map((file) => (
                                <div key={file.id} className="material-file-item" onClick={() => window.open(file.link, '_blank')}>
                                    <div className='material-file-left'>
                                        <Icon 
                                            url='/images/icons/file.svg'
                                            width="40" 
                                            height="40"
                                        />
                                        <span className="material-file-name">
                                            {file.name}
                                        </span> 
                                    </div>
                                    <div className='material-file-right'>
                                        <Icon url='/images/icons/link.svg' width="20px" height="20px"/>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="material-full-description">
                        <div dangerouslySetInnerHTML={{ __html: material.full_description }} />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MaterialPage;