import React, { useEffect, useState, useCallback } from 'react';
import './AddLessonModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import Select from 'react-select';

const createEmptyAnswer = () => ({
    key: `${Date.now()}-${Math.random()}`,
    answer: '',
    correct: false,
});

const createEmptyQuestion = () => ({
    key: `${Date.now()}-${Math.random()}`,
    question: '',
    answers: [createEmptyAnswer(), createEmptyAnswer()],
});

const AddLessonModal = ({ isOpen, onClose, onLessonAdded, onLessonCreated }) => {
    const [name, setName] = useState('');
    const [score, setScore] = useState(4);
    const [type, setType] = useState(1);
    const [link, setLink] = useState('');
    const [testQuestions, setTestQuestions] = useState([]);
    const [author, setAuthor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lessonTypes, setLessonTypes] = useState([]);
    const [authorList, setAuthorList] = useState([]);
    const token = localStorage.getItem('adminToken');

    const loadData = useCallback(async () => {
        setLoading(true);

        try {
            const typesRes = await adminFetch('http://localhost:5000/api/admin/lessons/getAddLessonInfo', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const typesData = await typesRes.json();

            if (typesData.success) {
                setLessonTypes(typesData.types);

                const formattedAuthors = typesData.authors.map((a) => ({
                    value: a.id,
                    label: `${a.name} ${a.surname}`.trim(),
                }));
                setAuthorList(formattedAuthors);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        if (type == 3 && testQuestions.length === 0) {
            setTestQuestions([createEmptyQuestion()]);
        }
        if (type != 3) {
            setTestQuestions([]);
        }
    }, [type]);

    const resetForm = () => {
        setName('');
        setScore(4);
        setType(1);
        setLink('');
        setAuthor(null);
        setTestQuestions([]);
    };

    const addQuestion = () => {
        setTestQuestions((prev) => [...prev, createEmptyQuestion()]);
    };

    const removeQuestion = (questionKey) => {
        if (!window.confirm('Удалить этот вопрос?')) return;

        setTestQuestions((prev) => {
            if (prev.length <= 1) return prev;
            return prev.filter((q) => q.key !== questionKey);
        });
    };

    const updateQuestionText = (questionKey, value) => {
        setTestQuestions((prev) =>
            prev.map((q) => (q.key === questionKey ? { ...q, question: value } : q))
        );
    };

    const addAnswer = (questionKey) => {
        setTestQuestions((prev) =>
            prev.map((q) =>
                q.key === questionKey
                    ? { ...q, answers: [...q.answers, createEmptyAnswer()] }
                    : q
            )
        );
    };

    const removeAnswer = (questionKey, answerKey) => {
        setTestQuestions((prev) =>
            prev.map((q) => {
                if (q.key !== questionKey || q.answers.length <= 1) return q;
                return { ...q, answers: q.answers.filter((a) => a.key !== answerKey) };
            })
        );
    };

    const updateAnswer = (questionKey, answerKey, field, value) => {
        setTestQuestions((prev) =>
            prev.map((q) => {
                if (q.key !== questionKey) return q;
                return {
                    ...q,
                    answers: q.answers.map((a) =>
                        a.key === answerKey ? { ...a, [field]: value } : a
                    ),
                };
            })
        );
    };

    const validateTestQuestions = () => {
        if (testQuestions.length === 0) {
            toast.error('Добавьте хотя бы один вопрос');
            return false;
        }

        for (let i = 0; i < testQuestions.length; i++) {
            const q = testQuestions[i];
            if (!q.question.trim()) {
                toast.error(`Заполните текст вопроса ${i + 1}`);
                return false;
            }

            const filledAnswers = q.answers.filter((a) => a.answer.trim());
            if (filledAnswers.length === 0) {
                toast.error(`Добавьте ответы к вопросу ${i + 1}`);
                return false;
            }

            if (!filledAnswers.some((a) => a.correct)) {
                toast.error(`Отметьте верный ответ у вопроса ${i + 1}`);
                return false;
            }
        }

        return true;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (type == 3 && !validateTestQuestions()) {
            return;
        }

        const payload = {
            name,
            score,
            type,
            link,
            author: author.value,
        };

        if (type == 3) {
            payload.testQuestions = testQuestions.map((q) => ({
                question: q.question.trim(),
                answers: q.answers
                    .filter((a) => a.answer.trim())
                    .map((a) => ({
                        answer: a.answer.trim(),
                        correct: a.correct,
                    })),
            }));
        }

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/lessons/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message,
                });
                return;
            }

            resetForm();

            if (onLessonCreated && data.position) {
                onLessonCreated(data.position);
            } else if (onLessonAdded) {
                onLessonAdded();
            }

            toast.success('Урок успешно добавлен');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay add-lesson-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить урок</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    {loading ? (
                        <div className="adminLoading">Загрузка...</div>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <div className="form-group">
                                <label className="input-label">Название</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="input-label">Баллы</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={score}
                                    onChange={(e) => setScore(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label className="input-label">Тип</label>
                                <select
                                    className="form-input"
                                    value={type}
                                    onChange={(e) => setType(Number(e.target.value))}
                                >
                                    {lessonTypes.length > 0
                                        ? lessonTypes.map((t) => (
                                              <option key={t.id} value={t.id}>
                                                  {t.ru_name}
                                              </option>
                                          ))
                                        : null}
                                </select>
                            </div>
                            <div className={`form-group ${type != 1 ? 'hidden' : ''}`}>
                                <label className="input-label">Ссылка на видео</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={link}
                                    onChange={(e) => setLink(e.target.value)}
                                />
                            </div>

                            {type == 3 && (
                                <div className="form-group test-questions-block">
                                    <label className="input-label">Вопросы теста</label>
                                    {testQuestions.map((q, qIndex) => (
                                        <div key={q.key} className="test-question-card">
                                            <div className="test-question-header">
                                                <span className="test-question-number">
                                                    Вопрос {qIndex + 1}
                                                </span>
                                                {testQuestions.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="admin-button admin-button-small"
                                                        onClick={() => removeQuestion(q.key)}
                                                    >
                                                        Удалить вопрос
                                                    </button>
                                                )}
                                            </div>
                                            <input
                                                className="form-input"
                                                type="text"
                                                placeholder="Текст вопроса"
                                                value={q.question}
                                                onChange={(e) =>
                                                    updateQuestionText(q.key, e.target.value)
                                                }
                                                required
                                            />
                                            <div className="test-answers-list">
                                                {q.answers.map((a) => (
                                                    <div key={a.key} className="test-answer-row">
                                                        <input
                                                            className="form-input form-input-answer"
                                                            type="text"
                                                            placeholder="Вариант ответа"
                                                            value={a.answer}
                                                            onChange={(e) =>
                                                                updateAnswer(
                                                                    q.key,
                                                                    a.key,
                                                                    'answer',
                                                                    e.target.value
                                                                )
                                                            }
                                                        />
                                                        <label className="test-answer-correct">
                                                            <input
                                                                type="checkbox"
                                                                checked={a.correct}
                                                                onChange={(e) =>
                                                                    updateAnswer(
                                                                        q.key,
                                                                        a.key,
                                                                        'correct',
                                                                        e.target.checked
                                                                    )
                                                                }
                                                            />
                                                            Верный
                                                        </label>
                                                        {q.answers.length > 1 && (
                                                            <button
                                                                type="button"
                                                                className="admin-button admin-button-small"
                                                                onClick={() =>
                                                                    removeAnswer(q.key, a.key)
                                                                }
                                                            >
                                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                                                                    <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                                                                    <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"/>
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                            <button
                                                type="button"
                                                className="admin-button admin-button-small"
                                                onClick={() => addAnswer(q.key)}
                                            >
                                                Добавить ответ
                                            </button>
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        className="admin-button"
                                        onClick={addQuestion}
                                    >
                                        Добавить вопрос
                                    </button>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="input-label">Автор</label>
                                <Select
                                    className="custom-select"
                                    classNamePrefix="select"
                                    value={author}
                                    onChange={setAuthor}
                                    options={authorList}
                                    required
                                    isSearchable
                                    isClearable
                                    menuPlacement="top"
                                    placeholder="Выберите автора"
                                />
                            </div>

                            <button className="admin-button" type="submit">
                                Добавить
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AddLessonModal;
