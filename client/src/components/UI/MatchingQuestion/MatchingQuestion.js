import React, { useState, useEffect, useCallback, useRef } from 'react';
import './MatchingQuestion.css';

const MatchingQuestion = ({ question, pairs, onMatchChange, userMatches }) => {
    const [leftItems, setLeftItems] = useState([]);
    const [rightItems, setRightItems] = useState([]);
    const [matches, setMatches] = useState(userMatches || {});
    const [draggedItem, setDraggedItem] = useState(null);
    const [dragOverTarget, setDragOverTarget] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 728);
    const questionRef = useRef(null);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 728);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const left = pairs.map(p => p.leftText);
        const right = [...pairs.map(p => p.rightText)];
        
        // Перемешиваем правую колонку
        for (let i = right.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [right[i], right[j]] = [right[j], right[i]];
        }
        
        setLeftItems(left);
        setRightItems(right);
    }, [pairs]);

    // Берем только несопоставленные элементы для драг-области
    const getUnmatchedRightItems = useCallback(() => {
        const matchedValues = Object.values(matches).filter(v => v !== '');
        return rightItems.filter(item => !matchedValues.includes(item));
    }, [matches, rightItems]);

    const handleDragStart = (e, rightText) => {
        e.stopPropagation();
        
        // Сохраняем информацию о перетаскиваемом элементе и его вопросе
        const dragData = {
            rightText: rightText,
            questionId: question.id
        };
        
        setDraggedItem(dragData);
        e.dataTransfer.effectAllowed = 'move';
        
        // Устанавливаем данные в разных форматах для совместимости
        try {
            e.dataTransfer.setData('application/json', JSON.stringify(dragData));
        } catch (error) {
            console.warn('Не удалось установить JSON данные:', error);
        }
        
        // Устанавливаем текстовые данные как запасной вариант
        e.dataTransfer.setData('text/plain', rightText);
        
        // Добавляем пользовательский атрибут к элементу
        e.target.setAttribute('data-question-id', question.id);
    };

    const handleDragEnd = (e) => {
        setDraggedItem(null);
        setDragOverTarget(null);
        
        // Очищаем атрибут
        if (e.target) {
            e.target.removeAttribute('data-question-id');
        }
    };

    const handleDragOver = (e, leftText) => {
        e.preventDefault();
        e.stopPropagation();
        
        // Проверяем, что перетаскиваемый элемент принадлежит этому же вопросу
        let isValidDrag = false;
        
        // Проверяем через состояние (если доступно)
        if (draggedItem && draggedItem.questionId === question.id) {
            isValidDrag = true;
        }
        
        // Проверяем через dataTransfer
        if (!isValidDrag) {
            try {
                if (e.dataTransfer.types.includes('application/json')) {
                    const jsonData = e.dataTransfer.getData('application/json');
                    if (jsonData) {
                        const dragData = JSON.parse(jsonData);
                        isValidDrag = dragData.questionId === question.id;
                    }
                }
            } catch (error) {
                // Игнорируем ошибки парсинга
                console.warn('Ошибка при проверке drag данных:', error);
            }
        }
        
        if (isValidDrag) {
            e.dataTransfer.dropEffect = 'move';
            setDragOverTarget(leftText);
        } else {
            e.dataTransfer.dropEffect = 'none';
            setDragOverTarget(null);
        }
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragOverTarget(null);
    };

    const handleDrop = (e, leftText) => {
        e.preventDefault();
        e.stopPropagation();
        
        let rightText = null;
        let isValidDrop = false;
        
        // Пытаемся получить данные из разных источников
        try {
            // Проверяем JSON данные
            if (e.dataTransfer.types.includes('application/json')) {
                const jsonData = e.dataTransfer.getData('application/json');
                if (jsonData) {
                    const dragData = JSON.parse(jsonData);
                    if (dragData.questionId === question.id) {
                        rightText = dragData.rightText;
                        isValidDrop = true;
                    }
                }
            }
            
            // Если JSON не сработал, проверяем состояние
            if (!isValidDrop && draggedItem && draggedItem.questionId === question.id) {
                rightText = draggedItem.rightText;
                isValidDrop = true;
            }
            
            // Последняя попытка - текстовые данные (только если это наш вопрос)
            if (!isValidDrop) {
                const textData = e.dataTransfer.getData('text/plain');
                if (textData && draggedItem && draggedItem.questionId === question.id) {
                    rightText = textData;
                    isValidDrop = true;
                }
            }
        } catch (error) {
            console.error('Ошибка при обработке drop:', error);
        }
        
        if (isValidDrop && rightText) {
            const newMatches = { ...matches };
            
            // Удаляем старую связь, если правая часть была привязана к другому элементу
            Object.keys(newMatches).forEach(key => {
                if (newMatches[key] === rightText && key !== leftText) {
                    delete newMatches[key];
                }
            });
            
            newMatches[leftText] = rightText;
            setMatches(newMatches);
            onMatchChange(question.id, newMatches);
        }
        
        setDraggedItem(null);
        setDragOverTarget(null);
    };

    const handleClear = (e, leftText) => {
        e.stopPropagation();
        e.preventDefault();
        const newMatches = { ...matches };
        delete newMatches[leftText];
        setMatches(newMatches);
        onMatchChange(question.id, newMatches);
    };

    const getMatchedRight = (leftText) => {
        return matches[leftText] || '';
    };

    return (
        <div className="matching-question" ref={questionRef} data-question-id={question.id}>
            <div className="matching-vertical-container">
                {/* Верхняя часть - левые элементы с зонами для бросания */}
                <div className="targets-section">
                    {leftItems.map((leftText, idx) => {
                        const matchedRight = getMatchedRight(leftText);
                        const isDragOver = dragOverTarget === leftText;
                        
                        return (
                            <div 
                                key={idx}
                                className={`target-item ${matchedRight ? 'matched' : ''} ${isDragOver ? 'drag-over' : ''}`}
                                onDragOver={(e) => handleDragOver(e, leftText)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, leftText)}
                            >
                                <div className="target-left-text">{leftText}</div>
                                {matchedRight ? (
                                    <div className="target-matched-box">
                                        <span className="matched-text">{matchedRight}</span>
                                        <button 
                                            className="clear-match-btn"
                                            onClick={(e) => handleClear(e, leftText)}
                                            title="Убрать сопоставление"
                                            type="button"
                                        >
                                            ×
                                        </button>
                                    </div>
                                ) : (
                                    <div className="target-placeholder">
                                        {isMobile ? 'Выберите вариант' : 'Перетащите вариант сюда'}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Нижняя часть - перетаскиваемые правые элементы */}
                <div className="draggables-section">
                    <div className="draggables-label">
                        {isMobile ? 'Варианты ответов:' : 'Перетащите варианты к соответствующим пунктам:'}
                    </div>
                    <div className="draggables-list">
                        {getUnmatchedRightItems().length > 0 ? (
                            getUnmatchedRightItems().map((rightText, idx) => (
                                <div
                                    key={`drag-${idx}`}
                                    className={`draggable-item ${draggedItem?.rightText === rightText ? 'dragging' : ''}`}
                                    draggable={true}
                                    onDragStart={(e) => handleDragStart(e, rightText)}
                                    onDragEnd={handleDragEnd}
                                    data-question-id={question.id}
                                >
                                    {rightText}
                                </div>
                            ))
                        ) : (
                            <div className="no-items-message">
                                Все варианты сопоставлены
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MatchingQuestion;