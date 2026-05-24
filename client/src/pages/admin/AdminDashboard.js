// Главная страница админки
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';
import { adminFetch } from '../../api/adminFetch';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    // Переменные подсчета пользователей
    const [usersCount, setUsersCount] = useState(0);
    const [lprCount, setLprCount] = useState(0);
    const [staffCount, setStaffCount] = useState(0);
    const [todayUsersCount, setTodayUsersCount] = useState(0);
    const [weekUsersCount, setWeekUsersCount] = useState(0);
    const [monthUsersCount, setMonthUsersCount] = useState(0);
    const [subCount, setSubCount] = useState(0)

    // Переменные подсчета компаний
    const [companyCount, setCompanyCount] = useState(0);

    // Переменные подсчета всего, связанного с обучением
    const [coursesCount, setCoursesCount] = useState(0);
    const [lessonsCount, setLessonsCount] = useState(0);

    useEffect(() => {
        const loadData = async () => {
            const token = localStorage.getItem('adminToken');

            setLoading(true);
            
            try {

                // Обращение к инфе о пользователях
                const countRes = await adminFetch('http://localhost:5000/api/admin/usersCount', {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                const countData = await countRes.json();
                
                if (countData.success) {
                    setUsersCount(countData.countAll);
                    setLprCount(countData.countLpr);
                    setStaffCount(countData.countStaff);
                    setTodayUsersCount(countData.countToday);
                    setWeekUsersCount(countData.countWeek);
                    setMonthUsersCount(countData.countMonth);
                    setSubCount(countData.countSub);
                }

                // Обращение к инфе о компаниях
                const companyRes = await adminFetch('http://localhost:5000/api/admin/companyCount', {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                const companyData = await companyRes.json();
                
                if (companyData.success) {
                    setCompanyCount(companyData.countAll);
                }

                // Обращение к инфе об обучении
                const coursesRes = await adminFetch('http://localhost:5000/api/admin/educationCount', {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                const coursesData = await coursesRes.json();
                
                if (coursesData.success) {
                    setCoursesCount(coursesData.countCourses);
                    setLessonsCount(coursesData.countLessons);
                }

            } catch (e) {
                console.error('Ошибка при загрузке данных: ', e);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [navigate]);

    if (loading) return <div className='adminLoading'>Загрузка...</div>;

    return (
        <div>
                
            <div className='admin-card'>
                <strong>Активные пользователи</strong>

                <div className='body-admin-card'>
                    <div className='inner-admin-card'>
                        Авторизованных сегодня
                        <p>{todayUsersCount}</p>
                    </div>
                    <div className='inner-admin-card'>
                        Авторизованных за неделю 
                        <p>{weekUsersCount}</p>
                    </div>
                    <div className='inner-admin-card'>
                        Авторизованных за месяц
                        <p>{monthUsersCount}</p>
                    </div>
                </div>
            </div>

            <div className='admin-card'>
                <strong>Пользовательская статистика</strong>

                <div className='body-admin-card'>
                    {/* <div className='inner-admin-card'>
                        Всего 
                        <p>{usersCount}</p>
                    </div> */}
                    <div className='inner-admin-card'>
                        Активных подписок
                        <p>{subCount}</p>
                    </div>
                    <div className='inner-admin-card'>
                        Всего ЛПР (активных)
                        <p>{lprCount}</p>
                    </div>
                    <div className='inner-admin-card'>
                        Всего сотрудников (активных)
                        <p>{staffCount}</p>
                    </div>
                </div>
            </div>

            <div className='admin-card'>
                <strong>Сводка по компаниям</strong>

                <div className='body-admin-card'>
                    <div className='inner-admin-card'>
                        Всего 
                        <p>{companyCount}</p>
                    </div>
                </div>
            </div>

            <div className='admin-card'>
                <strong>Сводка по обучению</strong>

                <div className='body-admin-card'>
                    <div className='inner-admin-card'>
                        Всего курсов 
                        <p>{coursesCount}</p>
                    </div>
                    <div className='inner-admin-card'>
                        Всего уроков 
                        <p>{lessonsCount}</p>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default AdminDashboard;