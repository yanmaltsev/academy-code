import React, { useMemo, useState } from 'react';
import './CourseLessonsBlock.css';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const ITEMS_PER_PAGE = 12;

const SortableBlock = ({ id, title, type, onRemove }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        padding: '14px 16px',
        background: isDragging ? '#1e201f' : '#171918',
        borderRadius: 10,
        marginBottom: 20,
        cursor: 'grab',
        userSelect: 'none',
        color: 'white',
        display: 'flex',
        justifyContent: 'space-between',
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <div className="file-name-gap">
                {type === 'Видео' ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-camera-video" viewBox="0 0 16 16">
                        <path d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2zm11.5 5.175 3.5 1.556V4.269l-3.5 1.556zM2 4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z" />
                    </svg>
                ) : type === 'Тест' ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-question-circle" viewBox="0 0 16 16">
                        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
                        <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286m1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94" />
                    </svg>
                ) : type === 'Файл' ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-file-earmark" viewBox="0 0 16 16">
                        <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5z" />
                    </svg>
                ) : (
                    type
                )}
                {title}
            </div>
            <button
                type="button"
                className="delete-lesson-button"
                onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }}
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onRemove(id);
                }}
            >
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
                    <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708" />
                </svg>
            </button>
        </div>
    );
};

const LessonTypeIcon = ({ typeName }) => {
    if (typeName === 'Видео') {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-camera-video" viewBox="0 0 16 16">
                <path d="M0 5a2 2 0 0 1 2-2h7.5a2 2 0 0 1 1.983 1.738l3.11-1.382A1 1 0 0 1 16 4.269v7.462a1 1 0 0 1-1.406.913l-3.111-1.382A2 2 0 0 1 9.5 13H2a2 2 0 0 1-2-2zm11.5 5.175 3.5 1.556V4.269l-3.5 1.556zM2 4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z" />
            </svg>
        );
    }
    if (typeName === 'Тест') {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-question-circle" viewBox="0 0 16 16">
                <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
                <path d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286m1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94" />
            </svg>
        );
    }
    if (typeName === 'Файл') {
        return (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-file-earmark" viewBox="0 0 16 16">
                <path d="M14 4.5V14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2h5.5zm-3 0A1.5 1.5 0 0 1 9.5 3V1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V4.5z" />
            </svg>
        );
    }
    return typeName;
};

const getPageNumbers = (current, total) => {
    const maxVisible = 3;
    const side = Math.floor(maxVisible / 2);

    let start = current - side;
    let end = current + side;

    if (start < 1) {
        end += 1 - start;
        start = 1;
    }
    if (end > total) {
        start -= end - total;
        end = total;
    }

    if (start < 1) start = 1;
    if (end > total) end = total;

    const pages = [];

    if (start > 1) {
        pages.push(1);
        if (start > 2) pages.push('...');
    }

    for (let i = start; i <= end; i++) {
        pages.push(i);
    }

    if (end < total) {
        if (end < total - 1) pages.push('...');
        pages.push(total);
    }

    return pages;
};

const CourseLessonsBlock = ({ orderedLessons, setOrderedLessons, otherLessons, setOtherLessons, onCreateNewLesson }) => {
    const [addExistLesson, setAddExistLesson] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        })
    );

    const sortableItems = useMemo(
        () =>
            orderedLessons.map((item) => ({
                ...item,
                sortableId: String(item.id),
                title: item.name,
            })),
        [orderedLessons]
    );

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (!over || active.id === over.id) return;

        setOrderedLessons((prev) => {
            const oldIndex = prev.findIndex((item) => String(item.id) === active.id);
            const newIndex = prev.findIndex((item) => String(item.id) === over.id);
            return arrayMove(prev, oldIndex, newIndex);
        });
    };

    const handleAddLesson = (lessonId) => {
        const lessonToAdd = otherLessons.find((lesson) => String(lesson.id) === String(lessonId));
        if (!lessonToAdd) return;

        setOrderedLessons((prevOrderedLessons) => {
            const alreadyExists = prevOrderedLessons.some((lesson) => String(lesson.id) === String(lessonId));
            if (alreadyExists) return prevOrderedLessons;
            return [...prevOrderedLessons, lessonToAdd];
        });

        setOtherLessons((prevOtherLessons) =>
            prevOtherLessons.filter((lesson) => String(lesson.id) !== String(lessonId))
        );
    };

    const handleRemoveLesson = (lessonId) => {
        const lessonToRemove = orderedLessons.find((lesson) => String(lesson.id) === String(lessonId));
        if (!lessonToRemove) return;

        setOtherLessons((prevOtherLessons) => {
            const alreadyExists = prevOtherLessons.some((lesson) => String(lesson.id) === String(lessonId));
            if (alreadyExists) return prevOtherLessons;
            return [lessonToRemove, ...prevOtherLessons];
        });

        setOrderedLessons((prevOrderedLessons) =>
            prevOrderedLessons.filter((lesson) => String(lesson.id) !== String(lessonId))
        );
    };

    const totalPages = Math.ceil(otherLessons.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentItems = otherLessons.slice(start, end);

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) setCurrentPage(page);
    };

    return (
        <div className="drag-block">
            <div className="drag-top">
                <p className="list-title margin-bottom-10">Список уроков</p>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={sortableItems.map((item) => item.sortableId)} strategy={verticalListSortingStrategy}>
                        {sortableItems.map((lesson) => (
                            <SortableBlock
                                key={lesson.id}
                                id={lesson.sortableId}
                                title={lesson.title}
                                type={lesson.type_name}
                                onRemove={handleRemoveLesson}
                            />
                        ))}
                    </SortableContext>
                </DndContext>

                <div className={`lesson-actions-buttons ${addExistLesson ? 'hidden' : ''}`}>
                    <button type="button" onClick={() => setAddExistLesson(true)} className="admin-button">
                        Добавить существующий урок
                    </button>
                    <button type="button" onClick={onCreateNewLesson} className="admin-button">
                        Создать новый урок
                    </button>
                </div>
            </div>
            <div className={`drag-bottom ${addExistLesson ? 'visible' : ''}`}>
                <div className="flex-title-button">
                    <p className="list-title">Добавить существующий урок</p>
                    <button type="button" onClick={() => setAddExistLesson(false)} className={`admin-button ${addExistLesson ? '' : 'hidden'}`}>
                        Закрыть
                    </button>
                </div>

                {totalPages > 1 && (
                    <div className="pagination-admin margin-bottom-15">
                        <button type="button" onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>
                            ←
                        </button>

                        {getPageNumbers(currentPage, totalPages).map((page, index) => {
                            if (page === '...') {
                                return (
                                    <span key={`dots-${index}`} className="ellipsis">
                                        ...
                                    </span>
                                );
                            }

                            return (
                                <button
                                    type="button"
                                    key={page}
                                    onClick={() => goToPage(page)}
                                    className={page === currentPage ? 'active' : ''}
                                >
                                    {page}
                                </button>
                            );
                        })}

                        <button type="button" onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>
                            →
                        </button>
                    </div>
                )}

                {currentItems.length > 0 ? (
                    currentItems.map((lesson) => (
                        <div key={lesson.id} className="lesson-item">
                            <button type="button" className="add-lesson-button" onClick={() => handleAddLesson(lesson.id)}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                    <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
                                    <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4" />
                                </svg>
                            </button>
                            <div className="file-name-gap">
                                {lesson.name}
                                <LessonTypeIcon typeName={lesson.type_name} />
                            </div>
                        </div>
                    ))
                ) : (
                    <p>Нет доступных уроков</p>
                )}
            </div>
        </div>
    );
};

export default CourseLessonsBlock;
