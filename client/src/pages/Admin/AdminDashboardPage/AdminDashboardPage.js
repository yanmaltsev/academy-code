// Главная страница админки
import React, { useEffect, useState } from 'react';
import './AdminDashboardPage.css';
import { adminFetch } from '../../../api/adminFetch';
import { API_BASE_URL } from '../../../api/api';

const AdminDashboard = () => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [todayUsersCount, setTodayUsersCount] = useState(0);
    const [weekUsersCount, setWeekUsersCount] = useState(0);
    const [monthUsersCount, setMonthUsersCount] = useState(0);
    const [subCount, setSubCount] = useState(0);
    const [lprCount, setLprCount] = useState(0);
    const [staffCount, setStaffCount] = useState(0);
    const [countUnlimited, setСountUnlimited] = useState(0);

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

    // Функция для безопасного парсинга JSON
    const parseJSONSafe = async (response, endpoint) => {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        } else {
            const text = await response.text();
            console.error(`Не JSON ответ от ${endpoint}:`, text.substring(0, 200));
            throw new Error(`Сервер вернул ${contentType || 'неизвестный формат'} вместо JSON`);
        }
    };

    useEffect(() => {
        const loadData = async () => {
            const token = localStorage.getItem('adminToken');
            
            // Проверяем наличие токена
            if (!token) {
                setError('Отсутствует токен авторизации');
                setLoading(false);
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const headers = { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                };

                // Делаем запросы с проверкой статуса
                const endpoints = [
                    { name: 'usersCount', url: `${API_BASE_URL}/admin/usersCount` },
                    { name: 'companyCount', url: `${API_BASE_URL}/admin/companyCount` },
                    { name: 'educationCount', url: `${API_BASE_URL}/admin/educationCount` },
                    { name: 'metrics', url: `${API_BASE_URL}/admin/dashboard/metrics` }
                ];

                const responses = await Promise.all(
                    endpoints.map(async (endpoint) => {
                        try {
                            const response = await adminFetch(endpoint.url, { headers });
                            
                            if (!response.ok) {
                                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                            }
                            
                            const data = await parseJSONSafe(response, endpoint.name);
                            return { name: endpoint.name, data, error: null };
                        } catch (err) {
                            console.error(`Ошибка загрузки ${endpoint.name}:`, err);
                            return { name: endpoint.name, data: null, error: err.message };
                        }
                    })
                );

                // Обрабатываем результаты
                const results = {};
                responses.forEach(({ name, data, error }) => {
                    results[name] = { data, error };
                });

                // usersCount
                if (results.usersCount.data?.success) {
                    const countData = results.usersCount.data;
                    setTodayUsersCount(countData.countToday || 0);
                    setWeekUsersCount(countData.countWeek || 0);
                    setMonthUsersCount(countData.countMonth || 0);
                    setSubCount(countData.countSub || 0);
                    setLprCount(countData.countLpr || 0);
                    setStaffCount(countData.countStaff || 0);
                    setActiveLearnersWeek(countData.activeLearnersWeek || 0);
                    setUsersWithCourses(countData.usersWithCourses || 0);
                    setExpiringSubscriptions7Days(countData.expiringSubscriptions7Days || 0);
                    setExpiringSubscriptions30Days(countData.expiringSubscriptions30Days || 0);
                    setExpiredSubscriptions(countData.expiredSubscriptions || 0);
                    setСountUnlimited(countData.countUnlimited || 0);
                } else if (results.usersCount.error) {
                    console.error('Ошибка usersCount:', results.usersCount.error);
                }

                // companyCount
                if (results.companyCount.data?.success) {
                    setCompanyCount(results.companyCount.data.countAll || 0);
                } else if (results.companyCount.error) {
                    console.error('Ошибка companyCount:', results.companyCount.error);
                }

                // educationCount
                if (results.educationCount.data?.success) {
                    setCoursesCount(results.educationCount.data.countCourses || 0);
                    setLessonsCount(results.educationCount.data.countLessons || 0);
                    setCourseAssignments(results.educationCount.data.courseAssignments || 0);
                    setAvgLessonCompletionPercent(results.educationCount.data.avgLessonCompletionPercent || 0);
                    setAvgCourseCompletionPercent(results.educationCount.data.avgCourseCompletionPercent || 0);
                    setTotalLessonCompletions(results.educationCount.data.totalLessonCompletions || 0);
                    setTotalCourseCompletions(results.educationCount.data.totalCourseCompletions || 0);
                    setLessonsInProgress(results.educationCount.data.lessonsInProgress || 0);
                    setAvgTestScorePercent(results.educationCount.data.avgTestScorePercent || 0);
                } else if (results.educationCount.error) {
                    console.error('Ошибка educationCount:', results.educationCount.error);
                }

                // Проверяем, есть ли ошибки у всех запросов
                const allFailed = Object.values(results).every(r => r.error);
                if (allFailed) {
                    setError('Не удалось загрузить данные. Проверьте подключение и авторизацию.');
                }

            } catch (e) {
                console.error('Ошибка при загрузке данных: ', e);
                setError(e.message || 'Произошла неизвестная ошибка');
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    if (loading) return <div className="adminLoading">Загрузка...</div>;
    
    if (error) {
        return (
            <div className="adminError">
                <p>Ошибка: {error}</p>
                <button onClick={() => window.location.reload()}>Повторить</button>
                <button onClick={() => {
                    localStorage.removeItem('adminToken');
                    window.location.href = '/admin/login';
                }}>Войти заново</button>
            </div>
        );
    }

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
                        Безлимитная подписка
                        <p>{countUnlimited}</p>
                    </div>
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