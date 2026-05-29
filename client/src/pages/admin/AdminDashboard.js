// Главная страница админки
import React, { useEffect, useState } from 'react';
import './AdminDashboard.css';
import { adminFetch } from '../../api/adminFetch';

const AdminDashboard = () => {
    const [loading, setLoading] = useState(true);

    const [todayUsersCount, setTodayUsersCount] = useState(0);
    const [weekUsersCount, setWeekUsersCount] = useState(0);
    const [monthUsersCount, setMonthUsersCount] = useState(0);
    const [subCount, setSubCount] = useState(0);
    const [lprCount, setLprCount] = useState(0);
    const [staffCount, setStaffCount] = useState(0);

    const [companyCount, setCompanyCount] = useState(0);
    const [coursesCount, setCoursesCount] = useState(0);
    const [lessonsCount, setLessonsCount] = useState(0);

    const [avgLessonCompletionPercent, setAvgLessonCompletionPercent] = useState(0);
    const [avgCourseCompletionPercent, setAvgCourseCompletionPercent] = useState(0);
    const [totalLessonCompletions, setTotalLessonCompletions] = useState(0);
    const [totalCourseCompletions, setTotalCourseCompletions] = useState(0);
    const [lessonsInProgress, setLessonsInProgress] = useState(0);
    const [courseAssignments, setCourseAssignments] = useState(0);
    const [usersWithCourses, setUsersWithCourses] = useState(0);
    const [avgTestScorePercent, setAvgTestScorePercent] = useState(0);
    const [activeLearnersWeek, setActiveLearnersWeek] = useState(0);

    const [expiringSubscriptions7Days, setExpiringSubscriptions7Days] = useState(0);
    const [expiringSubscriptions30Days, setExpiringSubscriptions30Days] = useState(0);
    const [expiredSubscriptions, setExpiredSubscriptions] = useState(0);

    useEffect(() => {
        const loadData = async () => {
            const token = localStorage.getItem('adminToken');
            setLoading(true);

            try {
                const headers = { Authorization: `Bearer ${token}` };

                const [countRes, companyRes, educationRes, metricsRes] = await Promise.all([
                    adminFetch('http://localhost:5000/api/admin/usersCount', { headers }),
                    adminFetch('http://localhost:5000/api/admin/companyCount', { headers }),
                    adminFetch('http://localhost:5000/api/admin/educationCount', { headers }),
                    adminFetch('http://localhost:5000/api/admin/dashboard/metrics', { headers }),
                ]);

                const countData = await countRes.json();
                const companyData = await companyRes.json();
                const educationData = await educationRes.json();
                const metricsData = await metricsRes.json();

                if (countData.success) {
                    setTodayUsersCount(countData.countToday);
                    setWeekUsersCount(countData.countWeek);
                    setMonthUsersCount(countData.countMonth);
                    setSubCount(countData.countSub);
                    setLprCount(countData.countLpr);
                    setStaffCount(countData.countStaff);
                }

                if (companyData.success) {
                    setCompanyCount(companyData.countAll);
                }

                if (educationData.success) {
                    setCoursesCount(educationData.countCourses);
                    setLessonsCount(educationData.countLessons);
                }

                if (metricsData.success) {
                    setAvgLessonCompletionPercent(metricsData.avgLessonCompletionPercent);
                    setAvgCourseCompletionPercent(metricsData.avgCourseCompletionPercent);
                    setTotalLessonCompletions(metricsData.totalLessonCompletions);
                    setTotalCourseCompletions(metricsData.totalCourseCompletions);
                    setLessonsInProgress(metricsData.lessonsInProgress);
                    setCourseAssignments(metricsData.courseAssignments);
                    setUsersWithCourses(metricsData.usersWithCourses);
                    setAvgTestScorePercent(metricsData.avgTestScorePercent);
                    setActiveLearnersWeek(metricsData.activeLearnersWeek);
                    setExpiringSubscriptions7Days(metricsData.expiringSubscriptions7Days);
                    setExpiringSubscriptions30Days(metricsData.expiringSubscriptions30Days);
                    setExpiredSubscriptions(metricsData.expiredSubscriptions);
                }
            } catch (e) {
                console.error('Ошибка при загрузке данных: ', e);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    if (loading) return <div className="adminLoading">Загрузка...</div>;

    return (
        <div>
            <div className="admin-card">
                <strong>Активные пользователи</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Авторизованных сегодня
                        <p>{todayUsersCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Авторизованных за неделю
                        <p>{weekUsersCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Авторизованных за месяц
                        <p>{monthUsersCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Проходили обучение за неделю
                        <p>{activeLearnersWeek}</p>
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <strong>Пользовательская статистика</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Активных подписок
                        <p>{subCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Всего ЛПР (активных)
                        <p>{lprCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Всего сотрудников (активных)
                        <p>{staffCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Пользователей с назначенными курсами
                        <p>{usersWithCourses}</p>
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <strong>Подписки</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Истекает в ближайшие 7 дней
                        <p>{expiringSubscriptions7Days}</p>
                    </div>
                    <div className="inner-admin-card">
                        Истекает в ближайшие 30 дней
                        <p>{expiringSubscriptions30Days}</p>
                    </div>
                    <div className="inner-admin-card">
                        Подписка уже истекла
                        <p>{expiredSubscriptions}</p>
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <strong>Сводка по компаниям</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Всего
                        <p>{companyCount}</p>
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <strong>Сводка по обучению</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Всего курсов
                        <p>{coursesCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Всего уроков
                        <p>{lessonsCount}</p>
                    </div>
                    <div className="inner-admin-card">
                        Назначений курсов
                        <p>{courseAssignments}</p>
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <strong>Прогресс обучения</strong>
                <div className="body-admin-card">
                    <div className="inner-admin-card">
                        Средний % прохождения уроков
                        <p>{avgLessonCompletionPercent}%</p>
                    </div>
                    <div className="inner-admin-card">
                        Средний % прохождения курсов
                        <p>{avgCourseCompletionPercent}%</p>
                    </div>
                    <div className="inner-admin-card">
                        Всего уроков пройдено
                        <p>{totalLessonCompletions}</p>
                    </div>
                    <div className="inner-admin-card">
                        Всего курсов пройдено
                        <p>{totalCourseCompletions}</p>
                    </div>
                    <div className="inner-admin-card">
                        Уроков в процессе
                        <p>{lessonsInProgress}</p>
                    </div>
                    <div className="inner-admin-card">
                        Средний балл по тестам
                        <p>{avgTestScorePercent}%</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
