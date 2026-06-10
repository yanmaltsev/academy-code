import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './DiskPage.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../../components/UI/Icon/Icon';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import AddFolderModal from '../../../../components/Modal/AcademyAvtokratiya/AddFolderModal/AddFolderModal';
import CustomTooltip from '../../../../components/UI/CustomTooltip/CustomTooltip';

const DiskPage = () => {
    document.title = 'Документы | Академия Автократии';
    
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
    const dropdownRef = useRef(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [fileDropdownOpen, setFileDropdownOpen] = useState(null);
    const [folderDropdownOpen, setFolderDropdownOpen] = useState(null);
    const [diskSize, setDiskSize] = useState({
        total_size: 0,
        total_size_formatted: '0 Б',
        max_size: 1073741824,
        max_size_formatted: '1 ГБ',
        remaining_size: 1073741824,
        remaining_size_formatted: '1 ГБ',
        percentage: 0,
        is_near_limit: false
    });

    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverId, setDragOverId] = useState(null);
    const [dragOverCrumbId, setDragOverCrumbId] = useState(null);
    const [userProfile, setUserProfile] = useState(null);
    
    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    const ALLOWED_FILE_TYPES = {
        // Документы Word
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        
        // Таблицы Excel
        '.xls': 'application/vnd.ms-excel',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        
        // Презентации PowerPoint
        '.ppt': 'application/vnd.ms-powerpoint',
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        
        // PDF
        '.pdf': 'application/pdf',
        
        // Текстовые
        '.txt': 'text/plain',
        '.rtf': 'application/rtf',
        
        // Изображения
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.bmp': 'image/bmp',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp'
    };

    // Массив допустимых расширений для input accept
    const ALLOWED_EXTENSIONS = Object.keys(ALLOWED_FILE_TYPES);

    // Максимальный размер файла (например, 50 MB)
    const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB в байтах

    // Функция для проверки файла
    const validateFile = (file) => {
        // Проверка размера
        if (file.size > MAX_FILE_SIZE) {
            return {
                valid: false,
                reason: `Превышен максимальный размер (${MAX_FILE_SIZE / (1024 * 1024)} MB)`
            };
        }
        
        // Получаем расширение файла
        const extension = '.' + file.name.split('.').pop().toLowerCase();
        
        // Проверяем расширение
        if (!ALLOWED_EXTENSIONS.includes(extension)) {
            return {
                valid: false,
                reason: `Недопустимый формат файла. Разрешены: ${ALLOWED_EXTENSIONS.join(', ')}`
            };
        }
        
        // Дополнительная проверка MIME-типа (если доступен)
        const expectedMimeType = ALLOWED_FILE_TYPES[extension];
        if (expectedMimeType && file.type && file.type !== expectedMimeType && !file.type.startsWith('image/')) {
            // Для некоторых типов файлов (например, .docx) браузер может не определять MIME-тип правильно
            console.warn(`MIME-тип не соответствует: ожидался ${expectedMimeType}, получен ${file.type}`);
        }
        
        return { valid: true };
    };

    const loadUserProfile = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/user/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();
            if (data.success) {
                setUserProfile(data.user);
            }
        } catch (error) {
            console.error('Ошибка загрузки профиля:', error);
        }
    }, []);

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
                position?.name === 'lpr' || position?.name === 'expert'
            );
            setIsLprOrDirector(hasLprOrDirector);
            return hasLprOrDirector;
        } catch (error) {
            console.error('Ошибка проверки должностей:', error);
            return false;
        }
    }, [userData]);

    // Загрузка размера диска
    const loadDiskSize = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/disk/size`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                setDiskSize(data);
            }
        } catch (error) {
            console.error('Ошибка загрузки размера диска:', error);
        }
    }, []);

    // Загрузка прав доступа пользователя
    const loadUserAccess = useCallback(async () => {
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

    // Проверка, есть ли права на редактирование
    const hasEditPermission = useCallback(() => {
        return isLprOrDirector || userAccess === 2;
    }, [isLprOrDirector, userAccess]);

    // Проверка, есть ли активная подписка
    const hasActiveSubscription = useCallback(() => {
        if (!userProfile) return false;
        
        // Если unlimited = true, подписка активна
        if (userProfile.unlimited === true) {
            return true;
        }
        
        // Если есть дата подписки и она не просрочена
        if (userProfile.date_unsubscription) {
            const unsubscriptionDate = new Date(userProfile.date_unsubscription);
            const currentDate = new Date();
            return unsubscriptionDate >= currentDate;
        }
        
        return false;
    }, [userProfile]);

    // Проверка, есть ли полный доступ на изменение (права + подписка)
    const hasEditAccess = useCallback(() => {
        return hasEditPermission() && hasActiveSubscription();
    }, [hasEditPermission, hasActiveSubscription]);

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
                ? `${API_BASE_URL}/disk/folder/${folderId}`
                : `${API_BASE_URL}/disk/folder`;
                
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
                    ? `${API_BASE_URL}/disk/folder/${draggedItem.id}/move`
                    : `${API_BASE_URL}/disk/file/${draggedItem.id}/move`;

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
                const response = await fetch(`${API_BASE_URL}/disk/folder/${currentId}`, {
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
        
        crumbs.unshift({ id: null, name: 'Документы' });
        setBreadcrumbs(crumbs);
    };

    // Загрузка файлов
    const uploadFiles = async (files) => {
        if (!files || files.length === 0 || !hasEditAccess()) return;
        
        // Преобразуем FileList в массив
        const fileArray = Array.from(files);
        
        // Валидация файлов
        const validFiles = [];
        const rejectedFiles = [];
        
        fileArray.forEach(file => {
            const validation = validateFile(file);
            if (validation.valid) {
                validFiles.push(file);
            } else {
                rejectedFiles.push({
                    name: file.name,
                    reason: validation.reason
                });
            }
        });
        
        // Показываем сообщение об отклоненных файлах
        if (rejectedFiles.length > 0) {
            const message = rejectedFiles.map(f => `${f.name}: ${f.reason}`).join('\n');
            alert(`Некоторые файлы не были загружены\n\n${message}`);
            
            if (validFiles.length === 0) return;
        }
        
        // Проверка свободного места на диске
        if (diskSize.remaining_size < MAX_FILE_SIZE) {
            const totalSize = validFiles.reduce((sum, file) => sum + file.size, 0);
            if (totalSize > diskSize.remaining_size) {
                alert(`Недостаточно места на диске. Доступно: ${diskSize.remaining_size_formatted}`);
                return;
            }
        }
        
        setUploading(true);
        
        try {
            const token = localStorage.getItem('token');
            const uploadPromises = validFiles.map(async (file) => {
                const formData = new FormData();
                
                // Сохраняем оригинальное имя файла с правильной кодировкой
                const utf8FileName = new File([file], file.name, {
                    type: file.type,
                    lastModified: file.lastModified
                });
                
                formData.append('file', utf8FileName, file.name);
                
                if (currentFolder?.id) {
                    formData.append('folderId', currentFolder.id);
                }
                
                const response = await fetch(`${API_BASE_URL}/disk/file`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                
                return await response.json();
            });
            
            const results = await Promise.all(uploadPromises);
            
            // Проверяем результаты
            const failedUploads = results.filter((data, index) => !data.success);
            if (failedUploads.length > 0) {
                console.error(`Не удалось загрузить ${failedUploads.length} файлов`);
            }
            
            // Обновляем содержимое папки
            // loadFolderContents(currentFolder?.id);

            if (validFiles.length > 0) {
                loadFolderContents(currentFolder?.id);
                loadDiskSize();
            }    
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
            const response = await fetch(`${API_BASE_URL}/disk/folder/${folderId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                loadFolderContents(currentFolder?.id);
                loadDiskSize();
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
            const response = await fetch(`${API_BASE_URL}/disk/file/${fileId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            const data = await response.json();
            
            if (data.success) {
                loadFolderContents(currentFolder?.id);
                loadDiskSize();
            }
        } catch (error) {
            console.error('Ошибка удаления файла:', error);
        }
    };

    // Скачивание файла
    const downloadFile = async (fileId, fileName) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/disk/file/${fileId}/download`, {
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
                `${API_BASE_URL}/disk/search?query=${encodeURIComponent(searchQuery)}`,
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
    };

    // Вернуться в корень
    const goToRoot = () => {
        if (!hasViewAccess()) return;
        setSearchResults(null);
        setSearchQuery('');
        navigate('/disk');
    };

    // Загружаем данные после проверки доступа
    useEffect(() => {
        if (accessChecked) {
            if (hasViewAccess()) {
                loadFolderContents(getFolderIdFromUrl());
                loadDiskSize();
                loadUserProfile();
            } else {
                setLoading(false);
            }
        }
    }, [accessChecked, hasViewAccess, loadFolderContents, loadDiskSize, loadUserProfile]);

    // Обработка изменения URL (кнопки назад/вперед браузера)
    useEffect(() => {
        if (accessChecked && hasViewAccess()) {
            const folderId = getFolderIdFromUrl();
            setSearchResults(null);
            setSearchQuery('');
            loadFolderContents(folderId);
        }
    }, [location.pathname]); // Срабатывает при изменении пути

    // Функция получения folderId из URL
    const getFolderIdFromUrl = useCallback(() => {
        const pathParts = location.pathname.split('/');
        const folderIndex = pathParts.indexOf('folder');
        const folderId = folderIndex !== -1 && folderIndex < pathParts.length - 1 
            ? pathParts[folderIndex + 1] 
            : null;
        return folderId;
    }, [location.pathname]);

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

    const handleClickOutside = useCallback((event) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
            setDropdownOpen(false);
            setFileDropdownOpen(null);
            setFolderDropdownOpen(null);
        }
    }, []);

    const toggleDropdown = () => {
        setDropdownOpen(!dropdownOpen);
        setFileDropdownOpen(null);
        setFolderDropdownOpen(null);
    };

    useEffect(() => {
        if (dropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }
    
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [dropdownOpen, handleClickOutside]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (fileDropdownOpen !== null) {
                // Проверяем, кликнули ли не по меню
                if (!event.target.closest('.dropdown')) {
                    setFileDropdownOpen(null);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [fileDropdownOpen]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (folderDropdownOpen !== null) {
                // Проверяем, кликнули ли не по меню
                if (!event.target.closest('.dropdown')) {
                    setFolderDropdownOpen(null);
                }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [folderDropdownOpen]);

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

    const handleBack = () => {
        if (!hasViewAccess()) return;
        setSearchResults(null);
        setSearchQuery('');
        
        if (currentFolder?.parent_id) {
            // Если есть родительская папка, переходим в неё
            navigate(`/disk/folder/${currentFolder.parent_id}`);
        } else {
            // Если родительской папки нет, переходим в корень
            navigate('/disk');
        }
    };

    return (
        <div className="page">
            <div className="container">
                <div className="header-page">
                    <div className='header-top'>
                        <div className="header-left">
                            <Icon url='/images/icons/disk_title.svg' width="48px" height="48px"/>
                            <h1 className="h1">Документы</h1>
                        </div>
                        <div className='header-right'>
                            <div className='disk-info'>
                                <div className='disk-size'><ProgressBar progress={diskSize.percentage}/></div>
                                <span>{diskSize.total_size_formatted} / {diskSize.max_size_formatted}</span>
                            </div>
                        </div>
                    </div>
                    <div className="header-bottom">
                        <div className="header-actions">
                            <div className="disk-search-input-wrapper">
                                <span className="search-prefix"><Icon url='/images/icons/search.svg' width="20px" height="20px"/></span>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Поиск файлов и папок..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="view-toggle">
                            <button 
                                className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                                onClick={() => setViewMode('grid')}
                            >
                                <img 
                                src={`/images/icons/tile${viewMode === 'grid' ? '_active' : ''}.svg`}
                                alt="Плитка"
                                width="48"
                                height="48"
                                />
                            </button>
                            <button 
                                className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
                                onClick={() => setViewMode('list')}
                            >
                                <img 
                                src={`/images/icons/row${viewMode === 'list' ? '_active' : ''}.svg`}
                                alt="Список"
                                width="48"
                                height="48"
                                />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Хлебные крошки */}
                {/* {!searchResults && breadcrumbs.length !== 0 && (
                    <div className="disk-breadcrumbs">
                        <div className='back-section' onClick={handleBack}>
                            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                            <span className="back-navigation__text">Назад</span>
                            <span>|</span>
                        </div>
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
                                        <span className="breadcrumb-separator">
                                            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                                        </span>
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                )} */}

                {/* Результаты поиска */}
                {searchResults ? (
                    <div className="disk-content">
                        {searchResults.folders.length === 0 && searchResults.files.length === 0 ? (
                            <div className="disk-section">
                                <div className="disk-empty">
                                    <div className='disk-empty-text' style={{display: "flex", flexDirection: "column"}}>
                                        <span>Ничего не найдено</span>
                                        <span>Попробуйте изменить поисковый запрос</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Папки в результатах поиска */}
                                {searchResults.folders.length > 0 && (
                                    <div className="disk-section">
                                        <div className='disk-section-title'>
                                            Папки
                                        </div>
                                        <div className={`disk-items ${viewMode}`}>
                                            {searchResults.folders.map(folder => (
                                                <div 
                                                    key={folder.id}
                                                    className="disk-item folder"
                                                    style={{display: "flex"}}
                                                    onClick={() => openFolder(folder.id)}
                                                >
                                                    <div className='disk-item-icon'>
                                                        <Icon url='/images/icons/folder_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name">{folder.name}</div>
                                                        <div className="disk-item-meta">
                                                            {folder.files_count || 0} файлов
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Файлы в результатах поиска */}
                                {searchResults.files.length > 0 && (
                                    <div className="disk-section">
                                        <div className='disk-section-title'>
                                            Файлы
                                        </div>
                                        <div className={`disk-items ${viewMode}`}>
                                            {searchResults.files.map(file => (
                                                <div 
                                                    key={file.id} 
                                                    className="disk-item file"
                                                     style={{display: "flex"}}
                                                >
                                                    <div className='disk-item-icon'>
                                                        <Icon url='/images/icons/file_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                        <div className={`dropdown-menu ${fileDropdownOpen === file.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                            <div className="dropdown-item" onClick={(e) => {
                                                                e.stopPropagation();
                                                                downloadFile(file.id, file.original_name);
                                                                setFileDropdownOpen(null);
                                                            }} 
                                                            style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                            >
                                                                Скачать
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name" title={file.original_name}>
                                                            {file.original_name}
                                                        </div>
                                                        <div className="disk-item-meta">
                                                            {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                ) : loading ? (
                    <div className="loading">
                        <p>Загрузка...</p>
                    </div>
                ) : (
                    /* Содержимое диска */
                    <div className="disk-content">
                        {/* Данные компании */}
                        {(folders.length !== 0 || files.length !== 0) ? (
                            <div className="disk-section">
                                {!searchResults && breadcrumbs.length !== 0 && (
                                    <div className='back-section' onClick={handleBack}>
                                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                                        <span className="back-navigation__text">Назад</span>
                                    </div>
                                )}
                                <div className='disk-section-title'>
                                    <Icon url='/images/icons/folder_yellow.svg' width={24} height={24}/>
                                    {(!currentFolder) ? (
                                        "Данные компании"
                                    ) : (
                                        currentFolder.name
                                    )}
                                </div>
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
                                                    style={{display: "flex"}}
                                                    className={`disk-item folder ${dragOverId === folder.id ? 'drag-over' : ''}`}
                                                >
                                                    <div className='disk-item-icon'>
                                                        <Icon url='/images/icons/folder_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                        {canEdit && (
                                                            <div className="disk-item-icon-actions">
                                                                <div className="dropdown">
                                                                    <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFileDropdownOpen(null); setDropdownOpen(false); setFolderDropdownOpen(folderDropdownOpen === folder.id ? null : folder.id);}}>
                                                                        <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                                    </div>
                                                                    <div className={`dropdown-menu ${folderDropdownOpen === folder.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                        <div className="dropdown-item" onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            deleteFolder(e, folder.id, folder.name)
                                                                            setFolderDropdownOpen(null);
                                                                        }} 
                                                                        style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                        >
                                                                            Удалить
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name">{folder.name}</div>
                                                        <div className="disk-item-meta">
                                                            {folder.files_count || 0} файлов
                                                        </div>
                                                    </div>
                                                    {canEdit && (
                                                        <div className="disk-item-actions">
                                                            <div className="dropdown">
                                                                <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFileDropdownOpen(null); setDropdownOpen(false); setFolderDropdownOpen(folderDropdownOpen === folder.id ? null : folder.id);}}>
                                                                    <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                                </div>
                                                                <div className={`dropdown-menu ${folderDropdownOpen === folder.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                    <div className="dropdown-item" onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        deleteFolder(e, folder.id, folder.name)
                                                                        setFolderDropdownOpen(null);
                                                                    }} 
                                                                    style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                    >
                                                                        Удалить
                                                                    </div>
                                                                </div>
                                                            </div>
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
                                                    style={{display: "flex"}}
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
                                                    <div className='disk-item-icon' onClick={() => downloadFile(file.id, file.original_name)}>
                                                        <Icon url='/images/icons/file_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                        <div className="disk-item-icon-actions">
                                                            <div className="dropdown">
                                                                <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFolderDropdownOpen(null); setDropdownOpen(false); setFileDropdownOpen(fileDropdownOpen === file.id ? null : file.id);}}>
                                                                    <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                                </div>
                                                                <div className={`dropdown-menu ${fileDropdownOpen === file.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                    <div className="dropdown-item" onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        downloadFile(file.id, file.original_name);
                                                                        setFileDropdownOpen(null);
                                                                    }} 
                                                                    style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                    >
                                                                        Скачать
                                                                    </div>
                                                                    {canEdit && (
                                                                        <div className="dropdown-item" onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            deleteFile(file.id, file.original_name)
                                                                            setFileDropdownOpen(null);
                                                                        }} 
                                                                        style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                        >
                                                                            Удалить
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name" title={file.original_name}>
                                                            {file.original_name}
                                                        </div>
                                                        <div className="disk-item-meta">
                                                            {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                    <div className="disk-item-actions">
                                                        <div className="dropdown">
                                                            <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFolderDropdownOpen(null); setDropdownOpen(false); setFileDropdownOpen(fileDropdownOpen === file.id ? null : file.id);}}>
                                                                <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                            </div>
                                                            <div className={`dropdown-menu ${fileDropdownOpen === file.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                <div className="dropdown-item" onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    downloadFile(file.id, file.original_name);
                                                                    setFileDropdownOpen(null);
                                                                }} 
                                                                style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                >
                                                                    Скачать
                                                                </div>
                                                                {canEdit && (
                                                                    <div className="dropdown-item" onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        deleteFile(file.id, file.original_name)
                                                                        setFileDropdownOpen(null);
                                                                    }} 
                                                                    style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                    >
                                                                        Удалить
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                    
                                    {hasEditPermission() ? (
                                        <div className="disk-add-item" ref={dropdownRef} style={{display: "flex"}}>
                                            <CustomTooltip text={!hasActiveSubscription() ? 'Доступно при активной подписке' : ''} position='top' width='-webkit-fill-available'>
                                                <div className="dropdown">
                                                    <button 
                                                        className="disk-add-button" 
                                                        onClick={hasEditAccess() ? toggleDropdown : undefined} 
                                                        style={{display: "flex",flexDirection: "column",gap: "10px"}}
                                                        disabled={!hasEditAccess()}
                                                    >
                                                        <Icon url="/images/icons/plus_gray.svg" width={46} height={46} />
                                                        Добавить
                                                    </button>
                                                    {hasEditAccess() && (
                                                        <div className={`dropdown-menu ${dropdownOpen ? 'show' : ''}`}>
                                                            <div 
                                                                className="dropdown-item" 
                                                                onClick={() => {
                                                                    handleAddFolder();
                                                                    setDropdownOpen(false);
                                                                }}
                                                                style={{display:"flex",alignItems:"center",gap:"10px",cursor:"pointer"}}
                                                            >
                                                                <Icon url='/images/icons/folder_small.svg' width={16} height={16}/>
                                                                <span>Папку</span>
                                                            </div>
                                                            <div 
                                                                className="dropdown-item" 
                                                                onClick={() => {
                                                                    fileInputRef.current?.click();
                                                                    setDropdownOpen(false);
                                                                }}
                                                                style={{display:"flex",alignItems:"center",gap:"10px",cursor:"pointer"}}
                                                            >
                                                                <Icon url='/images/icons/file_small.svg' width={16} height={16}/>
                                                                <span>Файл</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        style={{ display: 'none' }}
                                                        multiple
                                                        accept={ALLOWED_EXTENSIONS.join(',')}
                                                        onChange={(e) => uploadFiles(e.target.files)}
                                                    />
                                                </div>
                                            </CustomTooltip>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        ) : (currentFolder?.company_id !== null || !currentFolder) && (
                            <div className="disk-section">
                                {!searchResults && breadcrumbs.length !== 0 && (
                                    <div className='back-section' onClick={handleBack}>
                                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                                        <span className="back-navigation__text">Назад</span>
                                    </div>
                                )}
                                <div className='disk-section-title'>
                                    <Icon url='/images/icons/folder_yellow.svg' width={24} height={24}/>
                                    {(!currentFolder) ? (
                                        "Данные компании"
                                    ) : (
                                        currentFolder.name
                                    )}
                                </div>
                                <div className="disk-empty">
                                    <div className='disk-item-icon'>
                                        <Icon url='/images/icons/folder_big.svg' width={80} height={72} />
                                    </div>
                                    <div className='disk-empty-text' style={{display: "flex", flexDirection: "column"}}>
                                        <span>Папка пуста</span>
                                        <span>Загрузите файлы или создайте новую папку</span>
                                    </div>
                                    {hasEditPermission() ? (
                                        <div className="disk-add-item-empty" ref={dropdownRef} style={{width: "200px", margin:"0 auto"}}>
                                            <CustomTooltip text={!hasActiveSubscription() ? 'Доступно при активной подписке' : ''} position='bottom' width='200px'>
                                                <div className="dropdown" style={{width: "200px", left:"0"}}>
                                                    <button 
                                                        className="button button-normal button-primary-gradient" 
                                                        onClick={hasEditAccess() ? toggleDropdown : undefined}
                                                        style={{margin: "0 auto"}}
                                                        disabled={!hasEditAccess()}
                                                    >
                                                        Добавить
                                                        <img width="10" height="5" src="/images/icons/arrow_down_white.svg" alt="" />
                                                    </button>
                                                    {hasEditAccess() && (
                                                        <div className={`dropdown-menu ${dropdownOpen ? 'show' : ''}`} style={{width:"200px"}}>
                                                            <div 
                                                                className="dropdown-item" 
                                                                onClick={() => {
                                                                    handleAddFolder();
                                                                    setDropdownOpen(false);
                                                                }}
                                                                style={{display:"flex",alignItems:"center",gap:"10px",cursor:"pointer"}}
                                                            >
                                                                <Icon url='/images/icons/folder_small.svg' width={16} height={16}/>
                                                                <span>Папку</span>
                                                            </div>
                                                            <div 
                                                                className="dropdown-item" 
                                                                onClick={() => {
                                                                    fileInputRef.current?.click();
                                                                    setDropdownOpen(false);
                                                                }}
                                                                style={{display:"flex",alignItems:"center",gap:"10px",cursor:"pointer"}}
                                                            >
                                                                <Icon url='/images/icons/file_small.svg' width={16} height={16}/>
                                                                <span>Файл</span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    <input
                                                        type="file"
                                                        ref={fileInputRef}
                                                        style={{ display: 'none' }}
                                                        multiple
                                                        accept={ALLOWED_EXTENSIONS.join(',')}
                                                        onChange={(e) => uploadFiles(e.target.files)}
                                                    />
                                                </div>
                                            </CustomTooltip>
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        )}

                        {/* Общая документация */}
                        {(sharedFolders.length !== 0 || sharedFiles.length !== 0) ? (
                            <div className="disk-section">
                                {!searchResults && breadcrumbs.length !== 0 && (
                                    <div className='back-section' onClick={handleBack}>
                                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                                        <span className="back-navigation__text">Назад</span>
                                    </div>
                                )}
                                <div className='disk-section-title'>
                                    <Icon url='/images/icons/folder_yellow.svg' width={24} height={24}/>
                                    {(!currentFolder) ? (
                                        "Общая документация"
                                    ) : (
                                        currentFolder.name
                                    )}
                                </div>
                                <div className={`disk-items ${viewMode}`}>
                                    {/* Папки */}
                                    {sharedFolders.length > 0 && (
                                        <>
                                            {sharedFolders.map(folder => (
                                                <div 
                                                    key={folder.id}
                                                    className="disk-item folder"
                                                    style={{display: "flex"}}
                                                    onClick={() => openFolder(folder.id)}
                                                >
                                                    <div className='disk-item-icon'>
                                                        <Icon url='/images/icons/folder_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name">{folder.name}</div>
                                                        <div className="disk-item-meta">
                                                            {folder.files_count || 0} файлов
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
                                                <div key={file.id} className="disk-item file" style={{display: "flex"}}>
                                                    <div className='disk-item-icon' onClick={() => downloadFile(file.id, file.original_name)}>
                                                        <Icon url='/images/icons/file_big.svg' width={viewMode==='grid' ? 80 : 17} height={viewMode==='grid' ? 72 : 15} />
                                                        <div className="disk-item-icon-actions">
                                                            <div className="dropdown">
                                                                <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFolderDropdownOpen(null); setDropdownOpen(false); setFileDropdownOpen(fileDropdownOpen === file.id ? null : file.id);}}>
                                                                    <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                                </div>
                                                                <div className={`dropdown-menu ${fileDropdownOpen === file.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                    <div className="dropdown-item" onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        downloadFile(file.id, file.original_name);
                                                                        setFileDropdownOpen(null);
                                                                    }} 
                                                                    style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                    >
                                                                        Скачать
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="disk-item-info">
                                                        <div className="disk-item-name" title={file.original_name}>
                                                            {file.original_name}
                                                        </div>
                                                        <div className="disk-item-meta">
                                                            {file.size_formatted} • {file.created_by_name && `${file.created_by_name} ${file.created_by_surname}`}
                                                        </div>
                                                    </div>
                                                    <div className="disk-item-actions">
                                                        <div className="dropdown">
                                                            <div style={{height: "32px"}} onClick={(e) => {e.stopPropagation(); setFolderDropdownOpen(null); setDropdownOpen(false); setFileDropdownOpen(fileDropdownOpen === file.id ? null : file.id);}}>
                                                                <Icon url='/images/icons/3points_white.svg' width={32} height={32}/>
                                                            </div>
                                                            <div className={`dropdown-menu ${fileDropdownOpen === file.id ? 'show' : ''}`} style={{width: "150px"}}>
                                                                <div className="dropdown-item" onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    downloadFile(file.id, file.original_name);
                                                                    setFileDropdownOpen(null);
                                                                }} 
                                                                style={{display: "flex", alignItems:"center", gap:"10px", cursor:"pointer"}}
                                                                >
                                                                    Скачать
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : (currentFolder?.company_id === null || !currentFolder) && (
                            <div className="disk-section">
                                {!searchResults && breadcrumbs.length !== 0 && (
                                    <div className='back-section' onClick={handleBack}>
                                        <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                                        <span className="back-navigation__text">Назад</span>
                                    </div>
                                )}
                                <div className='disk-section-title'>
                                    <Icon url='/images/icons/folder_yellow.svg' width={24} height={24}/>
                                    {(!currentFolder) ? (
                                        "Общая документация"
                                    ) : (
                                        currentFolder.name
                                    )}
                                </div>
                                <div className="disk-empty">
                                    <div className='disk-item-icon'>
                                        <Icon url='/images/icons/folder_big.svg' width={80} height={72} />
                                    </div>
                                    <div className='disk-empty-text'>
                                        <span>Папка пуста</span>
                                    </div>
                                </div>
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