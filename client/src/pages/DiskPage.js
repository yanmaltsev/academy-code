import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import './DiskPage.css';
import AddFolderModal from '../components/AddFolderModal/AddFolderModal';

const DiskPage = () => {
    document.title = 'Диск файлов - Академия Автократии';
    
    const [currentFolder, setCurrentFolder] = useState(null);
    const [folders, setFolders] = useState([]);
    const [files, setFiles] = useState([]);
    const [sharedFolders, setSharedFolders] = useState([]);
    const [sharedFiles, setSharedFiles] = useState([]);
    const [breadcrumbs, setBreadcrumbs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState(null);
    const [viewMode, setViewMode] = useState('grid'); // grid или list
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [userAccess, setUserAccess] = useState(null);
    const [isLprOrDirector, setIsLprOrDirector] = useState(false);
    const [accessChecked, setAccessChecked] = useState(false);

    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    const [dragOverCrumbId, setDragOverCrumbId] = useState(null);
    
    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    // Проверка авторизации
    useEffect(() => {
        if (!userData || !token) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
            return;
        }
        
        if (token) {
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const expiryDate = new Date(payload.exp * 1000);
                const currentDate = new Date();
                
                if (currentDate > expiryDate) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = "/";
                }
            } catch (error) {
                console.error('Ошибка проверки токена:', error);
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = "/";
            }
        }
    }, [userData, token]);

    // Проверка должностей пользователя
    const checkUserPositions = useCallback(() => {
        try {
            const user = JSON.parse(userData);
            const hasLprOrDirector = user?.positions?.some(position => 
                position?.name === 'lpr'
            );
            setIsLprOrDirector(hasLprOrDirector);
            return hasLprOrDirector;
        } catch (error) {
            console.error('Ошибка проверки должностей:', error);
            return false;
        }
    }, [userData]);

    // Загрузка прав доступа пользователя
    const loadUserAccess = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch('/api/user/access', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                const diskAccess = data.access.find(item => item.id_page === 1);
                setUserAccess(diskAccess?.id_access || null);
                
                const hasLprDir = checkUserPositions();
                
                // Проверяем доступ после получения всех данных
                if (!diskAccess && !hasLprDir) {
                    navigate('/');
                }
            }
            setAccessChecked(true);
        } catch (error) {
            console.error('Ошибка загрузки прав доступа:', error);
            setAccessChecked(true);
        }
    }, [checkUserPositions, navigate]);

    useEffect(() => {
        loadUserAccess();
    }, [loadUserAccess]);

    // Проверка, есть ли доступ на изменение
    const hasEditAccess = useCallback(() => {
        return isLprOrDirector || userAccess === 2;
    }, [isLprOrDirector, userAccess]);

    // Проверка, есть ли доступ на просмотр
    const hasViewAccess = useCallback(() => {
        return isLprOrDirector || userAccess === 1 || userAccess === 2;
    }, [isLprOrDirector, userAccess]);

    // Загрузка содержимого папки
    const loadFolderContents = useCallback(async (folderId = null) => {
        if (!hasViewAccess()) {
            setLoading(false);
            return;
        }
        
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const url = folderId 
                ? `/api/disk/folder/${folderId}`
                : `/api/disk/folder`;
                
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                setCurrentFolder(data.currentFolder);

                const allFolders = data.folders || [];
                setSharedFolders(allFolders.filter(f => f.company_id === null));
                setFolders(allFolders.filter(f => f.company_id !== null));
                
                const allFiles = data.files || [];
                setSharedFiles(allFiles.filter(f => f.company_id === null));
                setFiles(allFiles.filter(f => f.company_id !== null));
                
                // Строим хлебные крошки
                await buildBreadcrumbs(folderId);
            }
        } catch (error) {
            console.error('Ошибка загрузки диска:', error);
        } finally {
            setLoading(false);
        }
    }, [hasViewAccess]);

    const moveItem = async (targetFolderId) => {
        if (!draggedItem || !hasEditAccess()) return;

        try {
            const token = localStorage.getItem('token');

            const url =
                draggedItem.type === 'folder'
                    ? `/api/disk/folder/${draggedItem.id}/move`
                    : `/api/disk/file/${draggedItem.id}/move`;

            const body =
                draggedItem.type === 'folder'
                    ? { parentId: targetFolderId }
                    : { folderId: targetFolderId };

            const response = await fetch(url, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            });

            const data = await response.json();

            if (data.success) {
                loadFolderContents(currentFolder?.id);
            } else {
                alert(data.message);
            }

        } catch (error) {
            console.error('Ошибка перемещения:', error);
        } finally {
            setDraggedItem(null);
            setDragOverCrumbId(null);
            setDragOverId(null);
        }
    };

    // Построение хлебных крошек
    const buildBreadcrumbs = async (folderId) => {
        if (!folderId) {
            setBreadcrumbs([]);
            return;
        }

        const crumbs = [];
        let currentId = folderId;
        
        while (currentId) {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`/api/disk/folder/${currentId}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                
                if (data.success && data.currentFolder) {
                    crumbs.unshift({
                        id: data.currentFolder.id,
                        name: data.currentFolder.name
                    });
                    currentId = data.currentFolder.parent_id;
                } else {
                    break;
                }
            } catch (error) {
                console.error('Ошибка загрузки крошек:', error);
                break;
            }
        }
        
        crumbs.unshift({ id: null, name: 'Диск' });
        setBreadcrumbs(crumbs);
    };

    // Загрузка файлов
    const uploadFiles = async (files) => {
        if (!files || files.length === 0 || !hasEditAccess()) return;
        
        setUploading(true);
        
        try {
            const token = localStorage.getItem('token');
            
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const formData = new FormData();
                
                const utf8FileName = new File([file], file.name, {
                    type: file.type,
                    lastModified: file.lastModified
                });
                
                formData.append('file', utf8FileName, file.name);
                
                if (currentFolder?.id) {
                    formData.append('folderId', currentFolder.id);
                }
                
                const response = await fetch(`/api/disk/file`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                
                const data = await response.json();
                
                if (!data.success) {
                    console.error('Ошибка загрузки файла:', data.message);
                }
            }
            
            loadFolderContents(currentFolder?.id);
            
        } catch (error) {
            console.error('Ошибка загрузки файлов:', error);
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    // Удаление папки
    const deleteFolder = async (e, folderId, folderName) => {
        e.stopPropagation();
        
        if (!hasEditAccess()) {
            alert('Недостаточно прав для удаления');
            return;
        }

        if (!window.confirm(`Вы уверены, что хотите удалить папку "${folderName}"?`)) {
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/disk/folder/${folderId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                loadFolderContents(currentFolder?.id);
            }
        } catch (error) {
            console.error('Ошибка удаления папки:', error);
        }
    };

    // Удаление файла
    const deleteFile = async (fileId, fileName) => {
        if (!hasEditAccess()) {
            alert('Недостаточно прав для удаления');
            return;
        }

        if (!window.confirm(`Вы уверены, что хотите удалить файл "${fileName}"?`)) {
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/disk/file/${fileId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                loadFolderContents(currentFolder?.id);
            }
        } catch (error) {
            console.error('Ошибка удаления файла:', error);
        }
    };

    // Скачивание файла
    const downloadFile = async (fileId, fileName) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/disk/file/${fileId}/download`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success && data.url) {
                // Создаем временную ссылку и скачиваем
                const link = document.createElement('a');
                link.href = data.url;
                link.download = data.fileName || fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
        } catch (error) {
            console.error('Ошибка скачивания файла:', error);
        }
    };

    // Поиск
    const search = async () => {
        if (!searchQuery.trim() || searchQuery.length < 2) {
            setSearchResults(null);
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(
                `/api/disk/search?query=${encodeURIComponent(searchQuery)}`,
                {
                    headers: { 'Authorization': `Bearer ${token}` }
                }
            );
            
            const data = await response.json();
            
            if (data.success) {
                setSearchResults({
                    folders: data.folders || [],
                    files: data.files || []
                });
            }
        } catch (error) {
            console.error('Ошибка поиска:', error);
        }
    };

    const handleAddFolder = () => {
        if (!hasEditAccess()) return;
        setIsAddModalOpen(true);
    };

    const handleCloseAddModal = () => {
        setIsAddModalOpen(false);
    };

    const handleFolderAdded = (newFolder) => {
        loadFolderContents(currentFolder?.id);
    };

    // Открыть папку
    const openFolder = (folderId) => {
        if (!hasViewAccess()) return;
        setSearchResults(null);
        setSearchQuery('');
        navigate(`/disk/folder/${folderId}`);
        loadFolderContents(folderId);
    };

    // Вернуться в корень
    const goToRoot = () => {
        if (!hasViewAccess()) return;
        setSearchResults(null);
        setSearchQuery('');
        navigate('/disk');
        loadFolderContents(null);
    };

    // Иконка для типа файла
    const getFileIcon = (mimeType, extension) => {
        if (mimeType?.startsWith('image/')) {
            return '🖼️';
        } else if (mimeType?.includes('pdf')) {
            return '📕';
        } else if (mimeType?.includes('word') || extension === '.docx' || extension === '.doc') {
            return '📘';
        } else if (mimeType?.includes('excel') || extension === '.xlsx' || extension === '.xls') {
            return '📗';
        } else if (mimeType?.includes('presentation') || extension === '.pptx' || extension === '.ppt') {
            return '📙';
        } else {
            return '📄';
        }
    };

    // Загружаем данные после проверки доступа
    useEffect(() => {
        if (accessChecked) {
            if (hasViewAccess()) {
                // Получаем folderId из URL
                const pathParts = window.location.pathname.split('/');
                const folderIndex = pathParts.indexOf('folder');
                const folderId = folderIndex !== -1 && folderIndex < pathParts.length - 1 
                    ? pathParts[folderIndex + 1] 
                    : null;
                
                loadFolderContents(folderId);
            } else {
                setLoading(false);
            }
        }
    }, [accessChecked, hasViewAccess, loadFolderContents]);

    // Debounce для поиска
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery && hasViewAccess()) {
                search();
            } else {
                setSearchResults(null);
            }
        }, 300);
        
        return () => clearTimeout(timer);
    }, [searchQuery, hasViewAccess]);

    // Показываем загрузку пока проверяется доступ
    if (!accessChecked) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Проверка доступа...</div>
                </div>
            </div>
        );
    }

    // Если нет доступа к просмотру, не рендерим страницу
    if (!hasViewAccess()) {
        return null;
    }

    const canEdit = hasEditAccess();

    return (
        <div className="page">
            <div className="container">
                {/* Шапка */}
                <div className="header-page">
                    <div className='header-left'>
                        <h1 className="h1">Диск</h1>
                    </div>
                    
                    <div className="header-right">
                        {((!currentFolder) || (currentFolder?.company_id !== null)) && canEdit && (
                            <>
                                <button className="button button-white" onClick={handleAddFolder} disabled={!canEdit}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M4 20C3.45 20 2.97917 19.8042 2.5875 19.4125C2.19583 19.0208 2 18.55 2 18V6C2 5.45 2.19583 4.97917 2.5875 4.5875C2.97917 4.19583 3.45 4 4 4H10L12 6H20C20.55 6 21.0208 6.19583 21.4125 6.5875C21.8042 6.97917 22 7.45 22 8V18C22 18.55 21.8042 19.0208 21.4125 19.4125C21.0208 19.8042 20.55 20 20 20H4Z" stroke="currentColor" fill="none" strokeWidth="1.5"/>
                                    </svg>
                                    Новая папка
                                </button>
                                
                               <button 
                                    className="button button-primary" 
                                    onClick={() => fileInputRef.current?.click()} 
                                    disabled={uploading || !canEdit}
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                        <path d="M6 2C5.45 2 4.97917 2.19583 4.5875 2.5875C4.19583 2.97917 4 3.45 4 4V20C4 20.55 4.19583 21.0208 4.5875 21.4125C4.97917 21.8042 5.45 22 6 22H18C18.55 22 19.0208 21.8042 19.4125 21.4125C19.8042 21.0208 20 20.55 20 20V8L14 2H6Z" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
                                        <path d="M14 2V8H20" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinejoin="round"/>
                                    </svg>
                                    {uploading ? 'Загрузка...' : 'Загрузить файлы'}
                                </button>
                            </>
                        )}
                        
                        <input
                            type="file"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            multiple
                            onChange={(e) => uploadFiles(e.target.files)}
                        />
                        
                        <div className="view-mode-buttons">
                            <button 
                                className={`button button-white ${viewMode === 'grid' ? 'active' : ''}`}
                                onClick={() => setViewMode('grid')}
                            >
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <rect x="2.5" y="2.5" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                    <rect x="11.5" y="2.5" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                    <rect x="2.5" y="11.5" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                    <rect x="11.5" y="11.5" width="6" height="6" rx="1.2" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                </svg>
                            </button>
                            <button 
                                className={`button button-white ${viewMode === 'list' ? 'active' : ''}`}
                                onClick={() => setViewMode('list')}
                            >
                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <rect x="3" y="3.5" width="14" height="2.5" rx="1" fill="currentColor"/>
                                    <rect x="3" y="8.5" width="14" height="2.5" rx="1" fill="currentColor"/>
                                    <rect x="3" y="13.5" width="14" height="2.5" rx="1" fill="currentColor"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Поиск */}
                <div className="disk-search">
                    <input
                        type="text"
                        className="form-input"
                        placeholder="Поиск файлов и папок..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Хлебные крошки */}
                {!searchResults && breadcrumbs.length !== 0 && (
                    <div className="disk-breadcrumbs">
                        {breadcrumbs.map((crumb, index) => {
                            const isRoot = crumb.id === null;
                            const canDrop = true && canEdit;

                            return (
                                <React.Fragment key={crumb.id ?? 'root'}>
                                    <span
                                        className={`breadcrumb-link ${dragOverCrumbId === crumb.id ? 'drag-over-crumb' : ''}`}
                                        onClick={() =>
                                            crumb.id === null ? goToRoot() : openFolder(crumb.id)
                                        }

                                        onDragOver={(e) => {
                                            if (!draggedItem || !canDrop || !canEdit) return;

                                            // запрещаем перемещать папку саму в себя
                                            if (
                                                draggedItem.type === 'folder' &&
                                                draggedItem.id === crumb.id
                                            ) {
                                                return;
                                            }

                                            e.preventDefault();
                                            setDragOverCrumbId(crumb.id);
                                        }}

                                        onDragLeave={() => setDragOverCrumbId(null)}

                                        onDrop={(e) => {
                                            e.preventDefault();

                                            if (!draggedItem || !canEdit) return;

                                            // защита от перемещения в себя
                                            if (
                                                draggedItem.type === 'folder' &&
                                                draggedItem.id === crumb.id
                                            ) {
                                                setDragOverCrumbId(null);
                                                return;
                                            }

                                            moveItem(crumb.id);

                                            setDragOverCrumbId(null);
                                        }}

                                    >
                                        {crumb.name}
                                    </span>

                                    {index < breadcrumbs.length - 1 && (
                                        <span className="breadcrumb-separator">›</span>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                )}

                {/* Результаты поиска */}
                {searchResults ? (
                    <div className="search-results">
                        <div className="search-results-header">
                            <h2 className='h2' style={{marginBottom:"0px"}}>Результаты поиска: {searchQuery}</h2>
                            <button 
                                className="clear-search-btn"
                                onClick={() => {
                                    setSearchQuery('');
                                    setSearchResults(null);
                                }}
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
                            </button>
                        </div>

                        {/* Папки в результатах поиска */}
                        {searchResults.folders.length > 0 && (
                            <div className="search-section">
                                <h3 className='h3'>Папки</h3>
                                <div className={`disk-items ${viewMode}`}>
                                    {searchResults.folders.map(folder => (
                                        <div 
                                            key={folder.id}
                                            className="disk-item folder"
                                            onClick={() => openFolder(folder.id)}
                                            draggable={canEdit}
                                            onDragStart={(e) => {
                                                if (!canEdit) return;
                                                e.stopPropagation();
                                                setDraggedItem({ type: 'folder', id: folder.id });
                                            }}
                                            onDragEnd={() => {
                                                setDraggedItem(null);
                                                setDragOverCrumbId(null);
                                                setDragOverId(null);
                                            }}
                                        >
                                            <div className="item-icon">📁</div>
                                            <div className="item-info">
                                                <div className="item-name">{folder.name}</div>
                                                <div className="item-meta">
                                                    {folder.files_count || 0} файлов, {folder.subfolders_count || 0} папок
                                                </div>
                                                <div className="item-meta">
                                                    {folder.created_by_name && `Создал: ${folder.created_by_name} ${folder.created_by_surname}`}
                                                </div>
                                            </div>
                                            {canEdit && (
                                                <div className="item-actions">
                                                    <button 
                                                        className="item-action-btn delete"
                                                        onClick={(e) => deleteFolder(e, folder.id, folder.name)}
                                                        title="Удалить"
                                                    >
                                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M3 6H17L15.5 18H4.5L3 6Z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                            <path d="M7 6V3.5C7 3.25 7.25 3 7.5 3H12.5C12.75 3 13 3.25 13 3.5V6" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                            <path d="M1.5 6H18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="10" y1="8.5" x2="10" y2="15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="7.5" y1="9.5" x2="7.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="12.5" y1="9.5" x2="12.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                        </svg>
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Файлы в результатах поиска */}
                        {searchResults.files.length > 0 && (
                            <div className="search-section">
                                <h3 className='h3'>Файлы</h3>
                                <div className={`disk-items ${viewMode}`}>
                                    {searchResults.files.map(file => (
                                        <div 
                                            key={file.id} 
                                            className="disk-item file"
                                            draggable={canEdit}
                                            onDragStart={(e) => {
                                                if (!canEdit) return;
                                                e.stopPropagation();
                                                setDraggedItem({ type: 'file', id: file.id });
                                            }}
                                            onDragEnd={() => {
                                                setDraggedItem(null);
                                                setDragOverCrumbId(null);
                                                setDragOverId(null);
                                            }}
                                        >
                                            <div className="item-icon">
                                                {file.preview_url ? (
                                                    <img 
                                                        src={file.preview_url} 
                                                        alt={file.original_name}
                                                        className="file-preview"
                                                        onClick={() => window.open(file.url, '_blank')}
                                                    />
                                                ) : (
                                                    <span onClick={() => downloadFile(file.id, file.original_name)}>
                                                        {getFileIcon(file.mime_type, file.extension)}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="item-info">
                                                <div className="item-name" title={file.original_name}>
                                                    {file.original_name}
                                                </div>
                                                <div className="item-meta">
                                                    {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                </div>
                                            </div>
                                            <div className="item-actions">
                                                <button 
                                                    className="item-action-btn"
                                                    onClick={() => downloadFile(file.id, file.original_name)}
                                                    title="Скачать"
                                                >
                                                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                                        <path d="M10 7V13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                        <path d="M7 10L10 13L13 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    </svg>
                                                </button>
                                                {canEdit && (
                                                    <button 
                                                        className="item-action-btn delete"
                                                        onClick={() => deleteFile(file.id, file.original_name)}
                                                        title="Удалить"
                                                    >
                                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M3 6H17L15.5 18H4.5L3 6Z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                            <path d="M7 6V3.5C7 3.25 7.25 3 7.5 3H12.5C12.75 3 13 3.25 13 3.5V6" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                            <path d="M1.5 6H18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="10" y1="8.5" x2="10" y2="15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="7.5" y1="9.5" x2="7.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                            <line x1="12.5" y1="9.5" x2="12.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                        </svg>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ) : loading ? (
                    <div className="loading">
                        <p>Загрузка...</p>
                    </div>
                ) : (
                    /* Содержимое диска */
                    <div className="disk-content">
                        {(folders.length !== 0 || files.length !== 0 || sharedFolders.length !== 0 || sharedFiles.length !== 0) && (
                            <div className="disk-section">
                                {(!currentFolder && sharedFolders.length > 0) &&(
                                    <h2 className="h2">
                                        Общая документация
                                    </h2>
                                )}
                                <div className={`disk-items ${viewMode}`}>
                                    {/* Папки */}
                                    {sharedFolders.length > 0 && (
                                        <>
                                            {sharedFolders.map(folder => (
                                                <div 
                                                    key={folder.id}
                                                    className="disk-item folder"
                                                    onClick={() => openFolder(folder.id)}
                                                >
                                                    <div className="item-icon">📁</div>
                                                    <div className="item-info">
                                                        <div className="item-name">{folder.name}</div>
                                                        <div className="item-meta">
                                                            {folder.files_count || 0} файлов, {folder.subfolders_count || 0} папок
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                    {/* Файлы */}
                                    {sharedFiles.length > 0 && (
                                        <>
                                            {sharedFiles.map(file => (
                                                <div key={file.id} className="disk-item file">
                                                    <div className="item-icon">
                                                        {file.preview_url ? (
                                                            <img 
                                                                src={file.preview_url} 
                                                                alt={file.original_name}
                                                                className="file-preview"
                                                                onClick={() => window.open(file.url, '_blank')}
                                                            />
                                                        ) : (
                                                            <span onClick={() => downloadFile(file.id, file.original_name)}>
                                                                {getFileIcon(file.mime_type, file.extension)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="item-info">
                                                        <div className="item-name" title={file.original_name}>
                                                            {file.original_name}
                                                        </div>
                                                        <div className="item-meta">
                                                            {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                    <div className="item-actions">
                                                        <button 
                                                            className="item-action-btn"
                                                            onClick={() => downloadFile(file.id, file.original_name)}
                                                            title="Скачать"
                                                        >
                                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                                                <path d="M10 7V13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                <path d="M7 10L10 13L13 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                </div>
                                {(!currentFolder) && (
                                    <h2 className="h2" style={{marginTop:"20px"}}>
                                        Данные компании
                                    </h2>
                                )}
                                <div className={`disk-items ${viewMode}`}>
                                    {/* Папки */}
                                    {folders.length > 0 && (
                                        <>
                                            {folders.map(folder => (
                                                <div 
                                                    key={folder.id}
                                                    draggable={canEdit}
                                                    onDragStart={(e) => {
                                                        if (!canEdit) return;
                                                        e.stopPropagation();
                                                        setDraggedItem({ type: 'folder', id: folder.id });
                                                    }}
                                                    onDragEnd={() => {
                                                        setDraggedItem(null);
                                                        setDragOverCrumbId(null);
                                                        setDragOverId(null);
                                                    }}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        if (!canEdit) return;
                                                        moveItem(folder.id);
                                                    }}
                                                    onClick={() => openFolder(folder.id)}
                                                    onDragOver={(e) => {
                                                        if (!canEdit) return;
                                                        e.preventDefault();
                                                        setDragOverId(folder.id);
                                                    }}
                                                    onDragLeave={() => setDragOverId(null)}
                                                    className={`disk-item folder ${dragOverId === folder.id ? 'drag-over' : ''}`}
                                                >
                                                    <div className="item-icon">📁</div>
                                                    <div className="item-info">
                                                        <div className="item-name">{folder.name}</div>
                                                        <div className="item-meta">
                                                            {folder.files_count || 0} файлов, {folder.subfolders_count || 0} папок
                                                        </div>
                                                        <div className="item-meta">
                                                            {folder.created_by_name && `${folder.created_by_name} ${folder.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                    {canEdit && (
                                                        <div className="item-actions">
                                                            <button 
                                                                className="item-action-btn delete"
                                                                onClick={(e) => deleteFolder(e, folder.id, folder.name)}
                                                                title="Удалить"
                                                            >
                                                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                    <path d="M3 6H17L15.5 18H4.5L3 6Z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                                    <path d="M7 6V3.5C7 3.25 7.25 3 7.5 3H12.5C12.75 3 13 3.25 13 3.5V6" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                                    <path d="M1.5 6H18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="10" y1="8.5" x2="10" y2="15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="7.5" y1="9.5" x2="7.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="12.5" y1="9.5" x2="12.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </>
                                    )}
                                    {/* Файлы */}
                                    {files.length > 0 && (
                                        <>
                                            {files.map(file => (
                                                <div 
                                                    key={file.id}
                                                    className="disk-item file"
                                                    draggable={canEdit}
                                                    onDragStart={(e) => {
                                                        if (!canEdit) return;
                                                        e.stopPropagation();
                                                        setDraggedItem({ type: 'file', id: file.id });
                                                    }}
                                                    onDragEnd={() => {
                                                        setDraggedItem(null);
                                                        setDragOverCrumbId(null);
                                                        setDragOverId(null);
                                                    }}
                                                >
                                                    <div className="item-icon">
                                                        {file.preview_url ? (
                                                            <img 
                                                                src={file.preview_url} 
                                                                alt={file.original_name}
                                                                className="file-preview"
                                                                onClick={() => window.open(file.url, '_blank')}
                                                            />
                                                        ) : (
                                                            <span onClick={() => downloadFile(file.id, file.original_name)}>
                                                                {getFileIcon(file.mime_type, file.extension)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="item-info">
                                                        <div className="item-name" title={file.original_name}>
                                                            {file.original_name}
                                                        </div>
                                                        <div className="item-meta">
                                                            {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                    <div className="item-actions">
                                                        <button 
                                                            className="item-action-btn"
                                                            onClick={() => downloadFile(file.id, file.original_name)}
                                                            title="Скачать"
                                                        >
                                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                <circle cx="10" cy="10" r="7.5" stroke="currentColor" strokeWidth="1.2" fill="none"/>
                                                                <path d="M10 7V13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                <path d="M7 10L10 13L13 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        </button>
                                                        {canEdit && (
                                                            <button 
                                                                className="item-action-btn delete"
                                                                onClick={() => deleteFile(file.id, file.original_name)}
                                                                title="Удалить"
                                                            >
                                                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                    <path d="M3 6H17L15.5 18H4.5L3 6Z" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                                    <path d="M7 6V3.5C7 3.25 7.25 3 7.5 3H12.5C12.75 3 13 3.25 13 3.5V6" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinejoin="round"/>
                                                                    <path d="M1.5 6H18.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="10" y1="8.5" x2="10" y2="15" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="7.5" y1="9.5" x2="7.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                    <line x1="12.5" y1="9.5" x2="12.5" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Пустая папка */}
                        {folders.length === 0 && files.length === 0 && (
                            <div className="disk-empty">
                                <div className="empty-icon">📁</div>
                                <h3 className='h3'>Папка пуста</h3>
                                <p>Загрузите файлы или создайте новую папку</p>
                            </div>
                        )}
                    </div>
                )}
            </div>
            <AddFolderModal 
                isOpen={isAddModalOpen && canEdit}
                onClose={handleCloseAddModal}
                onFolderAdded={handleFolderAdded}
                currentFolder={currentFolder}
            />
        </div>
    );
};

export default DiskPage;