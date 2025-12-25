import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './AdditionalFilePage.css';

const AdditionalFilePage = () => {
    const navigate = useNavigate();
    const { fileId } = useParams();
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(true);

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
        const loadFile = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/courses/files/${id}`, {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                });
                const data = await response.json();
                if (data.success) {
                    setFile(data.file);  
                    document.title = `${data.file.name} | Академия Автократии`;
                } else {
                    console.error('Ошибка загрузки файла:', data.message);
                    document.title = `Академия Автократии`;
                }
            } catch (error) {
                console.error('Ошибка загрузки файла:', error);
                document.title = `Академия Автократии`;
            } finally {
                setLoading(false);
            }
        };
        
        if (fileId) {
            loadFile(fileId);
        }
    }, [fileId]);

    const handleBack = () => {
        navigate(`/additional-materials/${file.id_course}`);
    };

    const renderLessonContent = () => {
        if (!file) return null;
        return (
            <div className="file-container">
                <iframe
                    src={getGoogleDocsEmbedUrl(file.link)}
                    width="100%"
                    height="600"
                    style={{ border: 'none' }}
                    title={file.name}
                    className="file-document"
                ></iframe>
            </div>
        );
    };

    // Функция для преобразования ссылки Google Docs в embed URL
    const getGoogleDocsEmbedUrl = (url) => {
        if (!url) return '';
        // Если это уже embed ссылка, возвращаем как есть
        if (url.includes('/embed')) {
            return url;
        }
        // Преобразуем обычную ссылку в embed
        try {
            const urlObj = new URL(url);
            const pathParts = urlObj.pathname.split('/');
            // Для Google Docs
            if (url.includes('docs.google.com')) {
                if (url.includes('/document/')) {
                    // Document
                    const docId = pathParts[3];
                    return `https://docs.google.com/document/d/${docId}/preview`;
                } else if (url.includes('/presentation/')) {
                    // Presentation
                    const presId = pathParts[3];
                    return `https://docs.google.com/presentation/d/${presId}/embed`;
                } else if (url.includes('/spreadsheets/')) {
                    // Spreadsheet
                    const sheetId = pathParts[3];
                    return `https://docs.google.com/spreadsheets/d/${sheetId}/preview`;
                }
            }
            if (url.includes('drive.google.com') && url.includes('/file/d/')) {
                const fileId = pathParts[3];
                return `https://drive.google.com/file/d/${fileId}/preview`;
            }
            return url;
        } catch (error) {
            console.error('Ошибка преобразования ссылки:', error);
            return url;
        }
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка файла...</div>
                </div>
            </div>
        );
    }

    if (!file) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Файл не найден</div>
                </div>
            </div>
        );
    }

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className="header-left">
                        <button className="button button-white" onClick={handleBack}>Назад</button>
                        <h1 className="h1">{file.name}</h1>
                    </div>
                </div>

                <div className="file-content">
                    {renderLessonContent()}
                </div>
            </div>
        </div>
    );
};

export default AdditionalFilePage;