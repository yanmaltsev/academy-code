// Страница редактирования курсов
import React, { useEffect, useState, useCallback } from 'react';
import Icon from '../../../UI/Icon/Icon';
import './EditCourseModal.css';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import CourseLessonsBlock from '../CourseLessonsBlock/CourseLessonsBlock';
import AddLessonModal from '../AddLessonModal/AddLessonModal';

const EditCourseModal = ({ isOpen, onClose, courseId, onCourseUpdated }) => {
    const [loading, setLoading] = useState(true);
    const [orderedLessons, setOrderedLessons] = useState([]);
    const [otherLessons, setOtherLessons] = useState([]);
    const [isAddLessonOpen, setIsAddLessonOpen] = useState(false);
    const [name, setName] = useState('');
    const [descr, setDescr] = useState('');
    const [type, setType] = useState(1);
    const [year, setYear] = useState(2026);
    const [image, setImage] = useState(null);
    const [userTypes, setUserTypes] = useState([]);

    const loadData = useCallback(async () => {
        const token = localStorage.getItem('adminToken');

        setLoading(true);

        try {
            const coursesRes = await adminFetch(`http://localhost:5000/api/admin/getCourses/${courseId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const coursesData = await coursesRes.json();

            if (coursesData.success) {
                const courseData = coursesData.requests[0];
                if (courseData) {
                    setName(courseData.name);
                    setDescr(courseData.description);
                    setYear(courseData.year);
                    setType(courseData.id_type_user);
                }
            }

            const lessonsRes = await adminFetch(`http://localhost:5000/api/admin/getCourses/lessons/${courseId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const lessonsData = await lessonsRes.json();

            if (lessonsData.success) {
                const loadedLessons = Array.isArray(lessonsData.requests) ? lessonsData.requests : [];
                setOrderedLessons(loadedLessons);
            }

            const otherLessonsRes = await adminFetch(`http://localhost:5000/api/admin/getCourses/otherLessons/${courseId}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const otherLessonsData = await otherLessonsRes.json();

            if (otherLessonsData.success) {
                const loadedOtherLessons = Array.isArray(otherLessonsData.requests) ? otherLessonsData.requests : [];
                setOtherLessons(loadedOtherLessons);
            }

            const typesRes = await adminFetch('http://localhost:5000/api/admin/courses/typesInfo', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const typesData = await typesRes.json();

            if (typesData.success) {
                setUserTypes(typesData.users);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [courseId]);

    useEffect(() => {
        if (!isOpen || !courseId) return;
        loadData();
    }, [isOpen, courseId, loadData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem('adminToken');

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('descr', descr);
            formData.append('type', type);
            formData.append('year', year);
            formData.append('id', courseId);
            formData.append('image', image);

            const response = await adminFetch('http://localhost:5000/api/admin/courses/edit', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message,
                });
                return;
            }

            if (onCourseUpdated) {
                onCourseUpdated();
            }

            toast.success('Курс успешно отредактирован');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const saveLessons = async () => {
        const token = localStorage.getItem('adminToken');

        try {
            const response = await adminFetch('http://localhost:5000/api/admin/courses/saveLessonsQueue', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ orderedMaterials: orderedLessons, id: courseId }),
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                toast.error('Ошибка', {
                    description: data.message,
                });
                return;
            }
            toast.success('Уроки сохранены успешно');
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const handleLessonCreated = (lesson) => {
        setIsAddLessonOpen(false);

        setOrderedLessons((prev) => {
            if (prev.some((l) => String(l.id) === String(lesson.id))) return prev;
            return [...prev, lesson];
        });

        setOtherLessons((prev) => prev.filter((l) => String(l.id) !== String(lesson.id)));
    };

    const handleClose = () => {
        onClose();
    };

    if (!isOpen) return null;

    if (isAddLessonOpen) {
        return (
            <AddLessonModal
                isOpen={true}
                onClose={() => setIsAddLessonOpen(false)}
                onLessonCreated={handleLessonCreated}
            />
        );
    }

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Редактировать курс</h2>
                    <button className="close-button" onClick={handleClose}>
                        <Icon width="30px" height="30px" url="/images/icons/close.svg" />
                    </button>
                </div>

                <div className="modal-body">
                    <form onSubmit={handleSubmit}>
                        <div className="flex-title-button">
                            <p className="list-title">Информация о курсе</p>
                            <button type="button" className="admin-button" onClick={saveLessons}>
                                Сохранить
                            </button>
                        </div>
                        <div className="form-group">
                            <label className="input-label">Название</label>
                            <input className="form-input" type="text" value={name} onChange={(e) => setName(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Описание</label>
                            <textarea className="form-input" rows={4} value={descr} onChange={(e) => setDescr(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Год</label>
                            <input className="form-input" type="number" value={year} onChange={(e) => setYear(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="input-label">Тип пользователя</label>
                            <select className="form-input" value={type} onChange={(e) => setType(e.target.value)}>
                                {userTypes.length > 0
                                    ? userTypes.map((u) => (
                                          <option key={u.id} value={u.id}>
                                              {u.name}
                                          </option>
                                      ))
                                    : null}
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="input-label">Изображение</label>
                            <input className="form-input" type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
                        </div>
                    </form>

                    <CourseLessonsBlock
                        orderedLessons={orderedLessons}
                        setOrderedLessons={setOrderedLessons}
                        otherLessons={otherLessons}
                        setOtherLessons={setOtherLessons}
                        onCreateNewLesson={() => setIsAddLessonOpen(true)}
                    />
                </div>
            </div>
        </div>
    );
};

export default EditCourseModal;
