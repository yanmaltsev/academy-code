import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CustomTooltip from '../components/UI/CustomTooltip/CustomTooltip';
import './TestPage.css';

const TestPage = () => {
    const navigate = useNavigate();
    const { lessonId } = useParams();
    const [test, setTest] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [userAnswers, setUserAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [results, setResults] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [courseId, setCourseId] = useState(null);
    const [previousAttempt, setPreviousAttempt] = useState(null);
    const [showTest, setShowTest] = useState(false);

    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!userData || !token){
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = "/";
    }
    if (token){
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expiryDate = new Date(payload.exp * 1000);
        const currentDate = new Date();
        
        if (currentDate > expiryDate) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = "/";
        }
    }

    useEffect(() => {
        if (lessonId) {
            loadTestData(lessonId);
        }
    }, [lessonId]);

    const loadTestData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            // Загружаем данные теста и предыдущие результаты
            const response = await fetch(`/api/tests/${id}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (data.success) {
                setTest(data.test);
                setQuestions(data.questions);
                setAnswers(data.answers);
                setCourseId(data.test.id_course);
                document.title = `${data.test.name} | Академия Автократии`;
                
                // Если есть предыдущая попытка, показываем результаты
                if (data.previousAttempt && !showTest) {
                    setPreviousAttempt(data.previousAttempt);
                    setResults({
                        correctAnswers: data.previousAttempt.score,
                        totalQuestions: data.questions.length,
                        percentage: Math.round((data.previousAttempt.score / data.questions.length) * 100)
                    });
                } else {
                    // Инициализируем пустые ответы пользователя
                    const initialAnswers = {};
                    data.questions.forEach(question => {
                        initialAnswers[question.id] = '';
                    });
                    setUserAnswers(initialAnswers);
                }
            } else {
                console.error('Ошибка загрузки теста:', data.message);
                document.title = `Академия Автократии`;
            }
        } catch (error) {
            console.error('Ошибка загрузки теста:', error);
            document.title = `Академия Автократии`;
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        if (results) {
            // Если есть результаты, возвращаемся на страницу урока
            navigate(`/test/${lessonId}`);
        } else {
            navigate(-1);
        }
    };

    const handleBackToCourse = () => {
        if (courseId) {
            navigate(`/course/${courseId}`);
        } else {
            navigate('/course/1');
        }
    };

    const handleAnswerChange = (questionId, answerId) => {
        setUserAnswers(prev => ({
            ...prev,
            [questionId]: answerId
        }));
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`/api/tests/${lessonId}/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    answers: userAnswers
                })
            });

            const data = await response.json();
            
            if (data.success) {
                setResults(data.results);
                setShowTest(false); // После отправки скрываем тест и показываем результаты

                if (data.previousAttempt) {
                    setPreviousAttempt(data.previousAttempt);
                }
            } else {
                console.error('Ошибка отправки теста:', data.message);
                alert('Произошла ошибка при отправке теста');
            }
        } catch (error) {
            console.error('Ошибка отправки теста:', error);
            alert('Произошла ошибка при отправке теста');
        } finally {
            setSubmitting(false);
        }
    };

    const handleRetry = () => {
        setResults(null);
        setPreviousAttempt(null);
        setShowTest(true);
        
        // Сбрасываем ответы пользователя
        const initialAnswers = {};
        questions.forEach(question => {
            initialAnswers[question.id] = '';
        });
        setUserAnswers(initialAnswers);
    };

    // Группируем ответы по вопросам
    const getAnswersForQuestion = (questionId) => {
        return answers.filter(answer => answer.id_question === questionId);
    };

    const getRetryButtonTitle = () => {
        if (!previousAttempt) return "";

        if (previousAttempt.attempt === 3) {
            return "Вы использовали все 3 попытки. Следующие 3 попытки откроются в 08:00 по МСК";
        }
        
        return '';
    };

    const ProgressBar = ({ progress, height = 10 }) => {
        return (
            <div className="progress-bar-container" style={{ height: `${height}px` }}>
                <div 
                    className="progress-bar-fill"
                    style={{ width: `${progress}%` }}
                ></div>
            </div>
        );
    };

    if (loading) {
        return (
            <div className="page">
                <div className="container">
                    <div className="loading">Загрузка теста...</div>
                </div>
            </div>
        );
    }

    if (!test) {
        return (
            <div className="page">
                <div className="container">
                    <div className="not-found">Тест не найден</div>
                </div>
            </div>
        );
    }

    // Если есть результаты И мы не хотим показывать тест, показываем страницу результатов
    if (results && !showTest) {
        return (
            <div className="page">
                <div className="container">
                    <div className="header-page test-header">
                        <div className="header-left">
                            <button className="button button-white" onClick={handleBackToCourse}>
                                Назад
                            </button>
                            <h1 className="h1">Тест: {test.name}</h1>
                        </div>
                    </div>

                    <div className="test-content">
                        <div className='progress'>
                            <div className="progress-header">
                                <p className="h3">Результат теста: {results.percentage >= 70 ? ("Тест пройден успешно!") : ("Тест не пройден")}</p>
                                <p className="progress-label">Прогресс: {results.percentage}% · Попытки сегодня: {previousAttempt.attempt}/3</p>
                            </div>
                            <ProgressBar progress={results.percentage} />
                            <div className="progress-stats">
                                Правильных ответов: {results.correctAnswers} из {results.totalQuestions}
                            </div>
                        </div>
                        <div className="test-footer">
                            <div></div>
                            <div className="results-actions">
                                <button className="button button-white" onClick={handleBackToCourse}>
                                    К урокам
                                </button>
                                <CustomTooltip 
                                    text={getRetryButtonTitle()}
                                    position="top"
                                    width="280px"
                                    delay={200}
                                    disabled={previousAttempt.attempt === 3}
                                >
                                    <button
                                        className="button button-primary"
                                        // title={getRetryButtonTitle()}
                                        onClick={handleRetry}
                                        disabled={previousAttempt.attempt === 3}
                                        style={{ position: 'relative' }}>
                                        Повторить
                                    </button>
                                </CustomTooltip>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Основной интерфейс теста (показывается когда showTest = true)
    return (
        <div className="page">
            <div className="container">
                <div className="header-page test-header">
                    <div className="header-left">
                        <button className="button button-white" onClick={handleBack}>
                            Назад
                        </button>
                        <h1 className="h1">Тест: {test.name}</h1>
                    </div>
                </div>

                <div className="test-content">
                    {questions.map((question, index) => (
                        <div key={question.id} className="question-card">
                            <div className="question-content">              
                                <h3 className="h3">{index + 1}. {question.question}</h3>

                                {question.image && (
                                    <div className="question-image">
                                        <img 
                                            src={question.image}
                                            alt={question.question} 
                                            className="question-img"
                                        />
                                    </div>
                                )}
                                
                                <div className="answers-list">
                                    {getAnswersForQuestion(question.id).map((answer) => (
                                        <label key={answer.id} className="answer-option">
                                            <input
                                                type="radio"
                                                name={`question-${question.id}`}
                                                value={answer.id}
                                                checked={userAnswers[question.id] === answer.id}
                                                onChange={() => handleAnswerChange(question.id, answer.id)}
                                                className="answer-radio"
                                            />
                                            <span className="answer-text">{answer.answer}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}
                    
                    {questions.length > 0 && (
                        <div className="test-footer">
                            <span className='score-footer'>Проходной балл: 70%</span>
                            <button 
                                className="button button-primary"
                                onClick={handleSubmit}
                                disabled={submitting || Object.keys(userAnswers).length === 0 || 
                                        Object.values(userAnswers).some(answer => answer === '')}
                            >
                                {submitting ? 'Проверка...' : 'Сдать'}
                            </button>
                        </div>
                    )}

                    {questions.length === 0 && (
                        <div className="not-found">
                            В этом тесте пока нет вопросов
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TestPage;