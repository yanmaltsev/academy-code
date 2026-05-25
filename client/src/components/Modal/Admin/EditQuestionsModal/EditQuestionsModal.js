import React, { useEffect, useState } from 'react';
import './EditQuestionsModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const createNewAnswerRow = (questionId, testId) => ({
    id: questionId,
    question: '',
    id_lesson: testId,
    id_answer: `new.${Date.now()}-${Math.random()}`,
    answer: '',
    correct: false,
});

const EditQuestionsModal = ({ isOpen, onClose, testLessonId, onQuestionsUpdated }) => {
    const [questionRows, setQuestionRows] = useState([]);
    const [changes, setChanges] = useState([]);
    const [deletedQuestionIds, setDeletedQuestionIds] = useState([]);
    const token = localStorage.getItem('adminToken');

    useEffect(() => {
        const loadQuestions = async () => {
            if (!isOpen || !testLessonId) return;

            setChanges([]);
            setDeletedQuestionIds([]);

            try {
                const questionsRes = await adminFetch(`http://localhost:5000/api/admin/getQuestions?id=${testLessonId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                });
                const questionsData = await questionsRes.json();

                if (!questionsData?.success) return;

                setQuestionRows(questionsData.requests);
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadQuestions();
    }, [isOpen, testLessonId, token]);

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
            id: item.id_answer,
            answer: item.answer,
            correct: item.correct,
        });
        return acc;
    }, {});
    const groupedQuestions = Object.values(groupedData);

    const buildChange = (answerId, questionId, testId, value, type) => {
        setChanges((prevChanges) => {
            const existingIndex = prevChanges.findIndex(
                (change) =>
                    (type === 'question'
                        ? change.questionId === questionId && change.type === type
                        : change.answerId === answerId && change.type === type)
            );

            if (existingIndex !== -1) {
                const updatedChanges = [...prevChanges];
                updatedChanges[existingIndex] = { answerId, questionId, testId, value, type };
                return updatedChanges;
            }

            return [...prevChanges, { answerId, questionId, testId, value, type }];
        });
    };

    const getAnswerValue = (answerId, fallback) => {
        const change = changes.find((c) => c.answerId === answerId && c.type === 'answer');
        return change !== undefined ? change.value : fallback;
    };

    const getCorrectValue = (answerId, fallback) => {
        const change = changes.find((c) => c.answerId === answerId && c.type === 'correct');
        return change !== undefined ? change.value : fallback;
    };

    const getDeleteValue = (answerId) => {
        const change = changes.find((c) => c.answerId === answerId && c.type === 'delete');
        return change === undefined;
    };

    const getQuestionValue = (questionId, fallback) => {
        const change = changes.find((c) => c.questionId === questionId && c.type === 'question');
        return change !== undefined ? change.value : fallback;
    };

    const addNewAnswer = (questionId) => {
        const sample = questionRows.find((m) => String(m.id) === String(questionId));
        setQuestionRows((prevRows) => [
            ...prevRows,
            {
                ...createNewAnswerRow(questionId, testLessonId),
                question: sample?.question ?? '',
            },
        ]);
    };

    const addNewQuestion = () => {
        const newQuestionId = `new.${Date.now()}-${Math.random()}`;
        setQuestionRows((prev) => [
            ...prev,
            { ...createNewAnswerRow(newQuestionId, testLessonId), question: '' },
            { ...createNewAnswerRow(newQuestionId, testLessonId), question: '' },
        ]);
    };

    const deleteQuestion = (questionId) => {
        if (!window.confirm('Удалить этот вопрос?')) return;

        if (String(questionId).startsWith('new.')) {
            setQuestionRows((prev) => prev.filter((m) => String(m.id) !== String(questionId)));
            setChanges((prev) => prev.filter((c) => String(c.questionId) !== String(questionId)));
            return;
        }

        setDeletedQuestionIds((prev) =>
            prev.includes(questionId) ? prev : [...prev, questionId]
        );
        setQuestionRows((prev) => prev.filter((m) => String(m.id) !== String(questionId)));
        setChanges((prev) => prev.filter((c) => String(c.questionId) !== String(questionId)));
    };

    const buildNewQuestionsPayload = () => {
        const newQuestionIds = [
            ...new Set(
                questionRows
                    .map((m) => m.id)
                    .filter((id) => String(id).startsWith('new.'))
            ),
        ];

        return newQuestionIds
            .map((qId) => {
                const rows = questionRows.filter((m) => String(m.id) === String(qId));
                const answers = rows
                    .filter((r) => getDeleteValue(r.id_answer))
                    .map((r) => ({
                        answer: String(getAnswerValue(r.id_answer, r.answer) || '').trim(),
                        correct: Boolean(getCorrectValue(r.id_answer, r.correct)),
                    }))
                    .filter((a) => a.answer);

                return {
                    question: String(getQuestionValue(qId, rows[0]?.question || '')).trim(),
                    testId: Number(testLessonId),
                    answers,
                };
            })
            .filter((nq) => nq.question && nq.answers.length > 0);
    };

    const hasPendingChanges = () => {
        const hasNew = questionRows.some((m) => String(m.id).startsWith('new.'));
        return changes.length > 0 || deletedQuestionIds.length > 0 || hasNew;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const newQuestions = buildNewQuestionsPayload();

        for (const nq of newQuestions) {
            if (!nq.answers.some((a) => a.correct)) {
                toast.error('У каждого нового вопроса должен быть хотя бы один верный ответ');
                return;
            }
        }

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/editQuestions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ changes, deletedQuestionIds, newQuestions }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', { description: data.message });
                return;
            }

            if (onQuestionsUpdated) {
                onQuestionsUpdated();
            }

            toast.success('Вопросы обновлены');
            handleClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        setChanges([]);
        setDeletedQuestionIds([]);
        setQuestionRows([]);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay questions-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактировать вопросы</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="questions-modal-actions">
                            <button
                                disabled={!hasPendingChanges()}
                                className="admin-button mb-15"
                                type="submit"
                            >
                                Сохранить
                            </button>
                            <button type="button" className="admin-button mb-15" onClick={addNewQuestion}>
                                Добавить вопрос
                            </button>
                        </div>
                    </form>

                    <table className="adminTable">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Вопрос</th>
                                <th>Ответы / Верный ли ответ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {groupedQuestions.length > 0 ? (
                                groupedQuestions.map((q) => (
                                    <tr key={q.id}>
                                        <td>{String(q.id).startsWith('new.') ? 'новый' : q.id}</td>
                                        <td>
                                            <div className="question-cell">
                                                <input
                                                    className="form-input form-input-small question-input"
                                                    type="text"
                                                    placeholder="Текст вопроса"
                                                    value={getQuestionValue(q.id, q.question)}
                                                    onChange={(e) =>
                                                        buildChange(null, q.id, q.id_lesson, e.target.value, 'question')
                                                    }
                                                />
                                                <button
                                                    type="button"
                                                    className="admin-button"
                                                    onClick={() => deleteQuestion(q.id)}
                                                >
                                                    Удалить вопрос
                                                </button>
                                            </div>
                                        </td>
                                        <td>
                                            <div className="answers-block">
                                                {q.answers.map((a) => (
                                                    <div
                                                        className={getDeleteValue(a.id) ? 'visible' : 'hidden'}
                                                        key={a.id}
                                                    >
                                                        <div className="answers-flex">
                                                            <input
                                                                className="form-input form-input-small"
                                                                onChange={(e) =>
                                                                    buildChange(
                                                                        a.id,
                                                                        q.id,
                                                                        q.id_lesson,
                                                                        e.target.value,
                                                                        'answer'
                                                                    )
                                                                }
                                                                type="text"
                                                                value={getAnswerValue(a.id, a.answer)}
                                                            />
                                                            <input
                                                                className="checkbox-answers"
                                                                onChange={(e) =>
                                                                    buildChange(
                                                                        a.id,
                                                                        q.id,
                                                                        q.id_lesson,
                                                                        e.target.checked,
                                                                        'correct'
                                                                    )
                                                                }
                                                                type="checkbox"
                                                                checked={Boolean(getCorrectValue(a.id, a.correct))}
                                                            />
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                buildChange(a.id, q.id, q.id_lesson, null, 'delete')
                                                            }
                                                            className="admin-button"
                                                        >
                                                            <svg
                                                                xmlns="http://www.w3.org/2000/svg"
                                                                width="16"
                                                                height="16"
                                                                fill="currentColor"
                                                                viewBox="0 0 16 16"
                                                            >
                                                                <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z" />
                                                                <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                ))}
                                                <button
                                                    type="button"
                                                    onClick={() => addNewAnswer(q.id)}
                                                    className="admin-button"
                                                >
                                                    Добавить ответ
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="3">Нет вопросов</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EditQuestionsModal;
