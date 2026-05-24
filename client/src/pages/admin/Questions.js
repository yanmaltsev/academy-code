// Страница вывода и редактирования вопросов
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import './Questions.css';
import { adminFetch } from '../../api/adminFetch';
import EditQuestionsModal from '../../components/Modal/Admin/EditQuestionsModal/EditQuestionsModal';

const ITEMS_PER_PAGE = 3;
const DEBOUNCE_DELAY = 1200;

const Questions = () => {
    const [questionRows, setQuestionRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isEditQuestionsModalOpen, setIsEditQuestionsModalOpen] = useState(false);
    const [testLessonId, setTestLessonId] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, DEBOUNCE_DELAY);

        return () => clearTimeout(timer);
    }, [search]);

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const encodedSearch = encodeURIComponent(debouncedSearch);
            const questionsRes = await adminFetch(`http://localhost:5000/api/admin/getQuestions?search=${encodedSearch}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const questionsData = await questionsRes.json();

            if (questionsData.success) {
                setQuestionRows(questionsData.requests);
                setCurrentPage(1);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [debouncedSearch]);

    const groupedByLesson = useMemo(() => {
        const groupedData = questionRows.reduce((acc, item) => {
            const question = item.id;
            if (!acc[question]) {
                acc[question] = {
                    id: item.id,
                    question: item.question,
                    lesson: item.name,
                    id_lesson: item.id_lesson,
                    answers: [],
                };
            }
            acc[question].answers.push({
                answer: item.answer,
                correct: item.correct,
            });
            return acc;
        }, {});

        const groupedQuestions = Object.values(groupedData);

        return groupedQuestions.reduce((acc, q) => {
            const lessonId = q.id_lesson;
            const lessonName = q.lesson || 'Без названия';

            if (!acc[lessonId]) {
                acc[lessonId] = {
                    id: lessonId,
                    name: lessonName,
                    questions: [],
                };
            }
            acc[lessonId].questions.push(q);
            return acc;
        }, {});
    }, [questionRows]);

    const lessonGroups = useMemo(() => Object.values(groupedByLesson), [groupedByLesson]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    const totalPages = Math.ceil(lessonGroups.length / ITEMS_PER_PAGE);
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const currentLessonGroups = lessonGroups.slice(start, end);

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) setCurrentPage(page);
    };

    const getPageNumbers = (current, total) => {
        const maxVisible = 3;
        const side = Math.floor(maxVisible / 2);

        let pageStart = current - side;
        let pageEnd = current + side;

        if (pageStart < 1) {
            pageEnd += 1 - pageStart;
            pageStart = 1;
        }
        if (pageEnd > total) {
            pageStart -= pageEnd - total;
            pageEnd = total;
        }

        if (pageStart < 1) pageStart = 1;
        if (pageEnd > total) pageEnd = total;

        const pages = [];

        if (pageStart > 1) {
            pages.push(1);
            if (pageStart > 2) pages.push('...');
        }

        for (let i = pageStart; i <= pageEnd; i++) {
            pages.push(i);
        }

        if (pageEnd < total) {
            if (pageEnd < total - 1) pages.push('...');
            pages.push(total);
        }

        return pages;
    };

    return (
        <div className="admin-content-gap">
            {createPortal(
                <input
                    className="form-input"
                    type="text"
                    value={search}
                    placeholder="Поиск по названию"
                    onChange={(e) => setSearch(e.target.value)}
                />,
                document.getElementById('header-content')
            )}

            {totalPages > 1 && (
                <div className="top-flex">
                    <div className="pagination-admin">
                        <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1}>←</button>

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
                                    key={page}
                                    onClick={() => goToPage(page)}
                                    className={page === currentPage ? 'active' : ''}
                                >
                                    {page}
                                </button>
                            );
                        })}

                        <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages}>
                            →
                        </button>
                    </div>
                </div>
            )}

            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Вопрос</th>
                        <th>Ответы</th>
                    </tr>
                </thead>
                <tbody>
                    {currentLessonGroups.length > 0 ? (
                        currentLessonGroups.map((lessonData) => (
                            <React.Fragment key={lessonData.id}>
                                <tr>
                                    <td colSpan="3">
                                        <div className="flex-lesson">
                                            {lessonData.name}
                                            <button
                                                className="admin-button"
                                                onClick={() => {
                                                    setIsEditQuestionsModalOpen(true);
                                                    setTestLessonId(lessonData.id);
                                                }}
                                            >
                                                Редактировать
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                                {lessonData.questions.map((q) => (
                                    <tr key={q.id}>
                                        <td>{q.id}</td>
                                        <td>{q.question}</td>
                                        <td>
                                            {q.answers.map((answer, id) => (
                                                <div
                                                    className={`answer ${answer.correct ? 'correct' : ''}`}
                                                    key={id}
                                                >
                                                    {answer.answer || '-'}
                                                </div>
                                            ))}
                                        </td>
                                    </tr>
                                ))}
                            </React.Fragment>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="3">Нет вопросов</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <EditQuestionsModal
                isOpen={isEditQuestionsModalOpen}
                onClose={() => setIsEditQuestionsModalOpen(false)}
                testLessonId={testLessonId}
                onQuestionsUpdated={loadData}
            />
        </div>
    );
};

export default Questions;
