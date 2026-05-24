import React, { useEffect, useState, useCallback } from 'react';
import './EditLessonModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import Select from 'react-select';

const EditLessonModal = ({ isOpen, onClose, lessonId, onLessonUpdated }) => {
    const [name, setName] = useState('');
    const [score, setScore] = useState(4);
    const [type, setType] = useState(1);
    const [link, setLink] = useState('');
    const [questions, setQuestions] = useState(null);
    const [author, setAuthor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [lessonTypes, setLessonTypes] = useState([]);
    const [authorList, setAuthorList] = useState([]);
    const [questionsList, setQuestionsList] = useState([]);
    const token = localStorage.getItem('adminToken');

    const loadData = useCallback(async () => {
        setLoading(true);

        try {
            let typesData;
            const typesRes = await adminFetch('http://localhost:5000/api/admin/lessons/getAddLessonInfo', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            typesData = await typesRes.json();

            let infoData;
            const infoRes = await adminFetch(`http://localhost:5000/api/admin/lessons/info/${lessonId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            infoData = await infoRes.json();

            if (typesData.success) {
                setLessonTypes(typesData.types);
                
                const formattedAuthors = typesData.authors.map(author => ({
                    value: author.id,
                    label: `${author.name} ${author.surname}`.trim(),
                }));
                setAuthorList(formattedAuthors);

                const formattedQuestions = typesData.questions.map(question => ({
                    value: question.id,
                    label: `${question.question}`.trim(),
                }));
                setQuestionsList(formattedQuestions);
            }

            if (infoData.success) {
                const lesson = infoData.requests[0];
                setName(lesson.name || '');
                setScore(lesson.scores || 4);
                setType(lesson.type || 1);
                setLink(lesson.link || '');
                setAuthor({
                    value: lesson.id_author,
                    label: `${lesson.author_name || ''} ${lesson.author_surname || ''}`.trim()
                });
                const selectedQuestions = infoData.questions.map(q => ({
                    value: q.id_question,
                    label: q.question
                }));
                setQuestions(selectedQuestions);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [lessonId]);

    useEffect(() => {
        if (!isOpen || !lessonId) return;
        loadData();
    }, [isOpen, lessonId, loadData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const questionsIds = questions ? questions.map(q => q.value) : [];

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/lessons/add', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ name, score, type, link, author: author.value, questions: questionsIds }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message
                });
                return;
            }

            setName('');
            setScore(4);
            setType(1);
            setLink('');
            setAuthor(null);
            setQuestions(null);

            if (onLessonUpdated) {
                onLessonUpdated();
            }

            toast.success('Урок успешно добавлен');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleClose = () => {
        setName('');
        setScore(4);
        setType(1);
        setLink('');
        setAuthor(null);
        setQuestions(null);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактировать урок</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="input-label">Название</label>
                            <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Баллы</label>
                            <input className="form-input" type="text" value={score} onChange={(e) => setScore(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Тип</label>
                            <select className="form-input" value={type} onChange={(e) => setType(e.target.value)}>
                                {lessonTypes.length > 0 ? (
                                    lessonTypes.map((t) => (
                                        <option key={t.id} value={t.id}>{t.ru_name}</option>
                                    ))
                                ) : null}
                            </select>
                        </div>
                        <div className={`form-group ${type != 1 ? 'hidden' : ''}`}>
                            <label className="input-label">Ссылка на видео</label>
                            <input className="form-input" type="text" value={link} onChange={(e) => setLink(e.target.value)} />
                        </div>
                        <div className={`form-group ${type != 3 ? 'hidden' : ''}`}>
                            <label className="input-label">Тест</label>
                            <Select className='custom-select' 
                                classNamePrefix="select" 
                                value={questions} onChange={setQuestions} 
                                options={questionsList} 
                                isSearchable isClearable isMulti
                                menuPlacement="top" placeholder="Выберите вопросы" 
                            />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Автор</label>
                            <Select className='custom-select' 
                                classNamePrefix="select" 
                                value={author} onChange={setAuthor} 
                                options={authorList} required 
                                isSearchable isClearable 
                                menuPlacement="top" placeholder="Выберите автора" 
                            />
                        </div>

                        <button className="admin-button" type="submit">Сохранить</button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditLessonModal;