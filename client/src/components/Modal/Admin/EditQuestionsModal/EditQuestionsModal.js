import React, { useEffect, useState } from 'react';
import './EditQuestionsModal.css';
import Icon from '../../../UI/Icon/Icon'
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';

const EditQuestionsModal = ({ isOpen, onClose, materialId, onMaterialUpdated }) => {
    const [name, setName] = useState('');
    const [materials, setMaterials] = useState([]);
    const [changes, setChanges] = useState([]);
    const token = localStorage.getItem('adminToken');

    useEffect(() => {
        const loadMaterials = async () => {
            if (!isOpen || !materialId) return;

            try {
                const materialsRes = await adminFetch(`http://localhost:5000/api/admin/getQuestions?id=${materialId}`, {
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                });
                const materialsData = await materialsRes.json();

                if (!materialsData?.success) return;

                setMaterials(materialsData.requests);

                if (!materials) return;

                setName(materials.name ?? '');
            } catch (e) {
                console.error('Ошибка при загрузке данных:', e);
            }
        };

        loadMaterials();
    }, [isOpen, materialId]);

    const groupedData = materials.reduce((acc, item) => {
        const question = item.id;
        if (!acc[question]) {
            acc[question] = {
                id: item.id,
                question: item.question,
                lesson: item.name,
                id_lesson: item.id_lesson,
                answers: []
            };
        }
        acc[question].answers.push({
            id: item.id_answer,
            answer: item.answer,
            correct: item.correct
        });
        return acc;
    }, {});
    const groupedMaterials = Object.values(groupedData);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/editQuestions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ changes }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                console.error('Ошибка:', data.message);
                return;
            }

            if (onMaterialUpdated) {
                onMaterialUpdated();
            }

            toast.success('Вопросы обновлены');

            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const buildChange = (answerId, questionId, testId, value, type) => {
        setChanges(prevChanges => {
            const existingIndex = prevChanges.findIndex(
                change => change.answerId === answerId && change.type === type
            );

            if (existingIndex !== -1) {
                const updatedChanges = [...prevChanges];
                updatedChanges[existingIndex] = { answerId, questionId, testId, value, type };
                return updatedChanges;
            } else {
                return [...prevChanges, { answerId, questionId, testId, value, type }];
            }
        });
        console.log(changes);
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

    const addNewAnswer = (questionId) => {
        setMaterials(prevMaterials => [
            ...prevMaterials,
            {
                id: questionId,
                id_answer: "new." + Math.random(),
                answer: '',
                correct: false,
            }
        ]);
    };

    const handleClose = () => {
        onClose();
        setChanges([]);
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
                        <button disabled={changes.length <= 0} className="admin-button mb-15" type="submit">Сохранить</button>
                    </form>

                    <table className="adminTable">
                        {/* <colgroup>
                            <col style={{ width: '5%' }} />
                            <col style={{ width: '45%' }} />
                            <col style={{ width: '35%' }} />
                            <col style={{ width: '15%' }} />
                        </colgroup> */}
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Название</th>
                                <th>Вопросы / Верный ли ответ</th>
                            </tr>
                        </thead>
                        <tbody>
                            {groupedMaterials.length > 0 ? (
                                groupedMaterials.map((q) => (
                                <tr key={q.id}>
                                    <td>{q.id}</td>
                                    <td>{q.question}</td>
                                    <td>
                                        <div className='answers-block'>
                                            {q.answers.map((a) => (
                                                <div className={getDeleteValue(a.id) ? "visible" : "hidden"} key={a.id}>
                                                    <div className='answers-flex'>
                                                        <input className='form-input form-input-small' onChange={(e) => buildChange(a.id, q.id, q.id_lesson, e.target.value, "answer")} type="text" value={getAnswerValue(a.id, a.answer)} />
                                                        <input className='checkbox-answers' onChange={(e) => buildChange(a.id, q.id, q.id_lesson, e.target.checked, "correct")} type="checkbox" checked={Boolean(getCorrectValue(a.id, a.correct))} />
                                                    </div>
                                                    <button onClick={() => buildChange(a.id, q.id, q.id_lesson, null, "delete")} className="admin-button">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"></path><path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3h11V2h-11z"></path></svg>
                                                    </button>
                                                </div>
                                            ))}
                                            <button onClick={() => addNewAnswer(q.id)} className="admin-button">Добавить ответ</button>
                                        </div>
                                    </td>
                                </tr>
                                ))
                            ) : (
                                <tr><td colSpan="3">Нет вопросов</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default EditQuestionsModal;