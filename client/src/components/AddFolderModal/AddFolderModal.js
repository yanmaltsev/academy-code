import React, { useState } from 'react';
import './AddFolderModal.css';

const AddFolderModal = ({ isOpen, onClose, onFolderAdded, currentFolder }) => {
    const [newFolderName, setNewFolderName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Сброс состояния при открытии/закрытии
    const handleClose = () => {
        setNewFolderName('');
        setError('');
        setLoading(false);
        onClose();
    };

    // Создание новой папки
    const createFolder = async () => {
        if (!newFolderName.trim()) {
            setError('Введите название папки');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/disk/folder`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: newFolderName.trim(),
                    parentId: currentFolder?.id || null
                })
            });

            const data = await response.json();

            if (data.success) {
                setNewFolderName('');
                if (onFolderAdded) {
                    onFolderAdded(data.folder);
                }
                handleClose();
            } else {
                setError(data.message || 'Ошибка при создании папки');
            }
        } catch (error) {
            console.error('Ошибка создания папки:', error);
            setError('Ошибка подключения к серверу');
        } finally {
            setLoading(false);
        }
    };

    // Обработчик нажатия Enter
    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !loading && newFolderName.trim()) {
            createFolder();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={handleClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Создание новой папки</h2>
                    <button className="close-button" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                    </button>
                </div>

                <div className="modal-body">
                    <div style={{marginTop: "24px"}}>
                        <div className="form-group">
                            <label className="input-label">Название папки</label>
                            <input
                                type="text"
                                className="form-input"
                                value={newFolderName}
                                onChange={(e) => {
                                    setNewFolderName(e.target.value);
                                    setError('');
                                }}
                                onKeyPress={handleKeyPress}
                                placeholder="Введите название"
                                autoFocus
                                disabled={loading}
                            />
                            {error && (
                                <div className="error-message" style={{marginTop:"20px"}}>
                                    {error}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button 
                            className="button button-white"
                            onClick={handleClose}
                            disabled={loading}
                        >
                            Отмена
                        </button>
                        <button 
                            className="button button-primary"
                            onClick={createFolder}
                            disabled={!newFolderName.trim() || loading}
                        >
                            {loading ? (
                                <>
                                    <span className="spinner"></span>
                                    Создание...
                                </>
                            ) : (
                                'Создать'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AddFolderModal;