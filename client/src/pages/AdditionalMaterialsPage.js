import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './AdditionalMaterialsPage.css';

const AdditionalMaterialsPage = () => {
    document.title = `Дополнительные материалы | Академия Автократии`;
    const navigate = useNavigate();
    const { courseId } = useParams();
    const [files, setFiles] = useState([]);
    const [courseName, setCourseName] = useState('');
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
        const loadFiles = async (id) => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/courses/${id}/additional-materials`, {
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

    const handleBack = () => {
        navigate(`/course/${courseId}`);
    };

    const handleFileClick = (fileId) => {
        navigate(`/additional-file/${fileId}`);
    };

    console.log(files);

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка урока...</div>
                </div>
            </div>
        );
    }

    if (!files) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Дополнительные материалы не найдены</div>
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
                        <h1 className="h1">Доп. материалы к уроку «{courseName}»</h1>
                    </div>
                </div>

                <div>
                    <div className="files-list">
                    {files.map((file) => (
                        <div key={file.id} className="card" onClick={() => handleFileClick(file.id)}>
                            <div className='files-left'>
                                <div className="files-info" style={{alignItems: 'center', display: 'flex'}}>
                                    <div className="files-icon">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="currentColor" strokeWidth="2"/>
                                            <polyline points="13 2 13 9 20 9" stroke="currentColor" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className="h3" style={{marginBottom:'0px'}}>
                                        Файл «{file.name}»
                                    </h3>
                                </div>
                            </div>
                            <div className='files-right'>
                                <button 
                                    className="button button-primary"
                                    onClick={() => handleFileClick(file.id)}
                                >
                                    Открыть файл
                                </button>
                            </div>
                        </div>
                    ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdditionalMaterialsPage;