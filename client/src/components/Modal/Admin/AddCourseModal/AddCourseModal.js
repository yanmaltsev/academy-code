import React, { useEffect, useState, useCallback } from 'react';
import './AddCourseModal.css';
import '../EditCourseModal/EditCourseModal.css';
import Icon from '../../../UI/Icon/Icon';
import { adminFetch } from '../../../../api/adminFetch';
import { toast } from 'sonner';
import CourseLessonsBlock from '../CourseLessonsBlock/CourseLessonsBlock';
import AddLessonModal from '../AddLessonModal/AddLessonModal';

const AddCourseModal = ({ isOpen, onClose, onCourseAdded }) => {
    const [name, setName] = useState('');
    const [descr, setDescr] = useState('');
    const [type, setType] = useState(1);
    const [image, setImage] = useState(null);
    const token = localStorage.getItem('adminToken');
    const [loading, setLoading] = useState(true);
    const [business, setBusiness] = useState([]);
    const [jobPositions, setJobPositions] = useState([]);
    const [userTypes, setUserTypes] = useState([]);
    const [selectedBusiness, setSelectedBusiness] = useState([]);
    const [selectedJobPositionIds, setSelectedJobPositionIds] = useState([]);
    const [orderedLessons, setOrderedLessons] = useState([]);
    const [otherLessons, setOtherLessons] = useState([]);
    const [isAddLessonOpen, setIsAddLessonOpen] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);

        try {
            const typesRes = await adminFetch('http://localhost:5000/api/admin/courses/typesInfo', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const typesData = await typesRes.json();

            if (typesData.success) {
                setBusiness(typesData.business);
                setUserTypes(typesData.users);
                setJobPositions(typesData.positions);
            }

            const lessonsRes = await adminFetch('http://localhost:5000/api/admin/lessons/get', {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            const lessonsData = await lessonsRes.json();

            if (lessonsData.success) {
                setOtherLessons(Array.isArray(lessonsData.requests) ? lessonsData.requests : []);
            }
        } catch (e) {
            console.error('Ошибка при загрузке данных:', e);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (!isOpen) return;
        setOrderedLessons([]);
        setIsAddLessonOpen(false);
        loadData();
    }, [isOpen, loadData]);

    const handleBusinessChange = (businessId) => {
        setSelectedBusiness((prev) =>
            prev.includes(businessId) ? prev.filter((id) => id !== businessId) : [...prev, businessId]
        );
    };

    const handleJobPositionChange = (jobPositionId) => {
        setSelectedJobPositionIds((prev) =>
            prev.includes(jobPositionId) ? prev.filter((id) => id !== jobPositionId) : [...prev, jobPositionId]
        );
    };

    const saveLessonsForCourse = async (courseId) => {
        if (orderedLessons.length === 0) return;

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
            toast.error('Курс создан, но уроки не сохранены', {
                description: data.message,
            });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const formData = new FormData();
            formData.append('name', name);
            formData.append('descr', descr);
            formData.append('type', type);
            formData.append('image', image);
            formData.append('business', JSON.stringify(selectedBusiness));
            formData.append('positions', JSON.stringify(selectedJobPositionIds));

            const response = await adminFetch('http://localhost:5000/api/admin/courses/add', {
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

            const courseId = data.course?.id;
            if (courseId) {
                await saveLessonsForCourse(courseId);
            }

            resetForm();

            if (onCourseAdded) {
                onCourseAdded();
            }

            toast.success('Курс успешно добавлен');
            onClose();
        } catch (err) {
            console.error('Ошибка:', err);
        }
    };

    const resetForm = () => {
        setName('');
        setDescr('');
        setType(1);
        setSelectedBusiness([]);
        setSelectedJobPositionIds([]);
        setImage(null);
        setOrderedLessons([]);
        setIsAddLessonOpen(false);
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
        resetForm();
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

    return (
        <div className="modal-overlay" onMouseDown={handleClose}>
            <div className="modal-content" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Добавить курс</h2>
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
                                <label className="input-label">Описание</label>
                                <input
                                    className="form-input"
                                    type="text"
                                    value={descr}
                                    onChange={(e) => setDescr(e.target.value)}
                                    required
                                />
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
                                <label className="input-label">Тип автобизнеса</label>
                                {business.length > 0
                                    ? business.map((b) => (
                                          <div className="checkbox-line" key={b.id}>
                                              <input
                                                  type="checkbox"
                                                  value={b.id}
                                                  checked={selectedBusiness.includes(b.id)}
                                                  onChange={() => handleBusinessChange(b.id)}
                                              />
                                              <p>{b.name}</p>
                                          </div>
                                      ))
                                    : null}
                            </div>
                            <div className="form-group">
                                <label className="input-label">Должность</label>
                                {jobPositions.length > 0
                                    ? jobPositions.map((p) => (
                                          <div className="checkbox-line" key={p.id}>
                                              <input
                                                  type="checkbox"
                                                  value={p.id}
                                                  checked={selectedJobPositionIds.includes(p.id)}
                                                  onChange={() => handleJobPositionChange(p.id)}
                                              />
                                              <p>{p.ru_name}</p>
                                          </div>
                                      ))
                                    : null}
                            </div>

                            <div className="form-group">
                                <label className="input-label">Изображение</label>
                                <input
                                    className="form-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setImage(e.target.files[0])}
                                    required
                                />
                            </div>

                            <CourseLessonsBlock
                                orderedLessons={orderedLessons}
                                setOrderedLessons={setOrderedLessons}
                                otherLessons={otherLessons}
                                setOtherLessons={setOtherLessons}
                                onCreateNewLesson={() => setIsAddLessonOpen(true)}
                            />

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

export default AddCourseModal;
