// Страница вывода и редактирования должностей
import React, { useEffect, useState, useCallback } from 'react';
import './Materials.css';
import { adminFetch } from '../../api/adminFetch';
import EditMaterialModal from '../../components/Modal/Admin/EditQuestionsModal/EditQuestionsModal';

const Materials = () => {
    const [materials, setMaterials] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isEditMaterialModalOpen, setIsEditMaterialModalOpen] = useState(false);
    const [materialId, setMaterialId] = useState("");

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const materialsRes = await adminFetch('http://localhost:5000/api/admin/getQuestions', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const materialsData = await materialsRes.json();

            if (materialsData.success) {
                setMaterials(materialsData.requests);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, []);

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
            answer: item.answer,
            correct: item.correct
        });
        return acc;
    }, {});
    const groupedMaterials = Object.values(groupedData);

    const groupedByLesson = groupedMaterials.reduce((acc, q) => {
        const lessonId = q.id_lesson;
        const lessonName = q.lesson || 'Без названия';
        
        if (!acc[lessonId]) {
            acc[lessonId] = {
                id: lessonId,
                name: lessonName,
                questions: []
            };
        }
        acc[lessonId].questions.push(q);
        return acc;
    }, {});

    useEffect(() => {
        loadData();
    }, [loadData]);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div className="admin-content-gap">
            <table className="adminTable">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Вопрос</th>
                        <th>Ответы</th>
                    </tr>
                </thead>
                <tbody>
                    {groupedMaterials.length > 0 ? (
                        Object.values(groupedByLesson).map((lessonData) => (
                            <React.Fragment key={lessonData.id}>
                                <tr>
                                    <td colSpan="3">
                                        <div className='flex-lesson'>
                                            {lessonData.name}
                                            <button className="admin-button" onClick={() => { setIsEditMaterialModalOpen(true); setMaterialId(lessonData.id); }}>Редактировать</button>
                                        </div>            
                                    </td>
                                </tr>
                                {lessonData.questions.map((q) => (
                                    <tr key={q.id}>
                                        <td>{q.id}</td>
                                        <td>{q.question}</td>
                                        <td>
                                            {q.answers.map((answer, id) => (
                                                <div className={`answer ${answer.correct ? 'correct' : ''}`} key={id}>{answer.answer || '-'}</div>
                                            ))}
                                        </td>
                                    </tr>
                                ))}
                            </React.Fragment>
                        ))
                    ) : (
                        <tr>
                            <td colSpan="3">Нет материалов</td>
                        </tr>
                    )}
                </tbody>
            </table>

            <EditMaterialModal
                isOpen={isEditMaterialModalOpen}
                onClose={() => setIsEditMaterialModalOpen(false)}
                materialId={materialId}
                onMaterialUpdated={loadData}
            />

        </div>
    );
};

export default Materials;