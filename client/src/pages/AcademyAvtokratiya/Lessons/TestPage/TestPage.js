import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import CustomTooltip from '../../../../components/UI/CustomTooltip/CustomTooltip';
import './TestPage.css';
import { API_BASE_URL } from '../../../../api/api';
import Icon from '../../../../components/UI/Icon/Icon';
import CourseContent from '../../../../components/CourseContent/CourseContent';
import ContentMenuModal from '../../../../components/Modal/AcademyAvtokratiya/ContentMenuModal/ContentMenuModal';
import ProgressBar from '../../../../components/UI/ProgressBar/ProgressBar';
import BackNavigation from '../../../../components/UI/BackNavigation/BackNavigation';
import ConfettiEffect from '../../../../components/UI/ConfettiEffect/ConfettiEffect';
import MatchingQuestion from '../../../../components/UI/MatchingQuestion/MatchingQuestion';

const TestPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { lessonId } = useParams();
    const [test, setTest] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState([]);
    const [userAnswers, setUserAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [results, setResults] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [courseId, setCourseId] = useState(null);
    const [courseName, setCourseName] = useState(null);
    const [previousAttempt, setPreviousAttempt] = useState(null);
    const [showTest, setShowTest] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 1024);
    const [showConfetti, setShowConfetti] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [matchingPairs, setMatchingPairs] = useState({}); // Пары для вопросов
    const [matchingUserAnswers, setMatchingUserAnswers] = useState({}); // Ответы пользователя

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

    const imageBaseUrl = 'https://academy-avtokratiya.storage.yandexcloud.net';
    const isAvtokratiyaPage = location.pathname.includes('/avtokratiya');

    useEffect(() => {
        if (lessonId) {
            loadTestData(lessonId);
        }
    }, [lessonId]);

    useEffect(() => {
        if (results) {
            const testContent = document.getElementById('test-content');
            
            if (testContent) {
                testContent.scrollIntoView({ 
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        }
    }, [results]);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 1024);
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Функция обработки изменений в matching вопросах
    const handleMatchingChange = (questionId, matches) => {
        setMatchingUserAnswers(prev => ({
            ...prev,
            [questionId]: matches
        }));
    };

    const handleOpenMenu = (e) => {
        e.stopPropagation();
        setIsMenuOpen(true);
    };

    const handleCloseMenu = () => {
        setIsMenuOpen(false);
    };

    const loadTestData = async (id) => {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/tests/${id}`, {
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
                
                const shuffledAnswers = [...data.answers];
                for (let i = shuffledAnswers.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [shuffledAnswers[i], shuffledAnswers[j]] = [shuffledAnswers[j], shuffledAnswers[i]];
                }
                setAnswers(shuffledAnswers);

                // Сохраняем matching пары
                const matchingPairsData = data.matchingPairs || {};
                setMatchingPairs(matchingPairsData);

                setCourseId(data.test.id_course);
                setCourseName(data.test.name_course);
                document.title = data.test.name;
                
                if (data.previousAttempt && !showTest) {
                    setPreviousAttempt(data.previousAttempt);
                    setResults({
                        correctAnswers: data.previousAttempt.score,
                        totalQuestions: data.questions.length,
                        percentage: Math.round((data.previousAttempt.score / data.questions.length) * 100)
                    });
                } else {
                    // Инициализируем пустые ответы для обычных вопросов
                    const initialAnswers = {};
                    data.questions.forEach(question => {
                        if (question.type !== 2) { // Только для обычных вопросов
                            initialAnswers[question.id] = '';
                        }
                    });
                    setUserAnswers(initialAnswers);
                }
            } else {
                console.error('Ошибка загрузки теста:', data.message);
                setErrorMessage(data.message);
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
        if (isAvtokratiyaPage)
            navigate(`/avtokratiya/course/${courseId}`);
        else
            navigate(`/course/${courseId}`);
    };

    const handleAnswerChange = (questionId, answerId, isMultipleCorrect) => {
        if (isMultipleCorrect) {
            setUserAnswers(prev => {
                const currentAnswers = prev[questionId] || [];
                const newAnswers = currentAnswers.includes(answerId)
                    ? currentAnswers.filter(id => id !== answerId)
                    : [...currentAnswers, answerId];
                return {
                    ...prev,
                    [questionId]: newAnswers
                };
            });
        } else {
            setUserAnswers(prev => ({
                ...prev,
                [questionId]: answerId
            }));
        }
    };

    const handleSubmit = async () => {
        setSubmitting(true);
        try {
            const token = localStorage.getItem('token');
            
            // Форматируем matching ответы для отправки на сервер
            const formattedMatchingAnswers = {};
            Object.keys(matchingUserAnswers).forEach(questionId => {
                const matches = matchingUserAnswers[questionId];
                // Преобразуем объект { "левый текст": "правый текст" } в массив пар
                formattedMatchingAnswers[questionId] = Object.entries(matches).map(([leftText, rightText]) => ({
                    leftText,
                    rightText
                }));
            });
            
            const response = await fetch(`${API_BASE_URL}/tests/${lessonId}/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    answers: userAnswers,
                    matchingAnswers: formattedMatchingAnswers // ✅ Отправляем отформатированные ответы
                })
            });

            const data = await response.json();
            
            if (data.success) {
                setResults(data.results);
                setShowTest(false);

                if (data.previousAttempt) {
                    setPreviousAttempt(data.previousAttempt);
                }

                const percentage = Math.round((data.results.correctAnswers / data.results.totalQuestions) * 100);
                if (percentage >= 70) {
                    setShowConfetti(true);
                }

                window.dispatchEvent(new CustomEvent('refreshCourseContent'));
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
        setShowConfetti(false);
        setMatchingUserAnswers({}); // ✅ Сбрасываем matching ответы

        const shuffledAnswers = [...answers];
        for (let i = shuffledAnswers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffledAnswers[i], shuffledAnswers[j]] = [shuffledAnswers[j], shuffledAnswers[i]];
        }
        setAnswers(shuffledAnswers);
        
        const initialAnswers = {};
        questions.forEach(question => {
            if (question.type !== 2) {
                initialAnswers[question.id] = '';
            }
        });
        setUserAnswers(initialAnswers);
    };

    const getAnswersForQuestion = (questionId) => {
        return answers.filter(answer => answer.id_question === questionId);
    };

    const hasMultipleCorrectAnswers = (questionId) => {
        const questionAnswers = answers.filter(answer => answer.id_question === questionId);
        const correctCount = questionAnswers.filter(answer => answer.correct === true).length;
        return correctCount > 1;
    };

    const getRetryButtonTitle = () => {
        if (!previousAttempt) return "";
        if (previousAttempt.attempt === 3) {
            return "Вы использовали все 3 попытки. Следующие 3 попытки откроются в 08:00 по МСК";
        }
        return '';
    };

    // Проверка, все ли вопросы отвечены
    const isAllQuestionsAnswered = () => {
        // Проверяем обычные вопросы
        const regularQuestions = questions.filter(q => q.type !== 2);
        const allRegularAnswered = regularQuestions.every(question => {
            const answer = userAnswers[question.id];
            if (Array.isArray(answer)) {
                return answer.length > 0;
            }
            return answer && answer !== '';
        });
        
        // Проверяем matching вопросы
        const matchingQuestionsList = questions.filter(q => q.type === 2);
        const allMatchingAnswered = matchingQuestionsList.every(question => {
            const matches = matchingUserAnswers[question.id];
            const pairs = matchingPairs[question.id] || [];
            return matches && Object.keys(matches).length === pairs.length;
        });
        
        return allRegularAnswered && allMatchingAnswered;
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
                    <div className="not-found">{errorMessage || "Тест не найден"}</div>
                </div>
            </div>
        );
    }
    
    return (
        <div className="page">
            <ConfettiEffect 
                active={showConfetti} 
                duration={3000}
                onComplete={() => setShowConfetti(false)}
            />
            <div className="container">
                <div className='content-lesson-course'>
                    <div className='content-lesson'>
                        <div className='back-section' onClick={handleBack}>
                            <Icon url='/images/icons/arrow_back.svg' width={5} height={10} />
                            <span className="back-navigation__text">Назад</span>
                            <span>|</span>
                            <span className='extra_text'>{courseName}</span>
                            <div style={{marginLeft: "auto"}}>
                                {isMobile && (
                                    <div onClick={handleOpenMenu} style={{height: "40px"}}>
                                        <Icon className='burger' url='/images/icons/burger.svg' width={40} height={40}/>
                                    </div>
                                )}
                            </div>
                        </div>
                        {(results && !showTest) ?
                            (<div className="test-content" id="test-content">
                                <div className='test-header'>
                                    <div className='test-title'>
                                        <span>Тест. {test.name}</span>
                                    </div>
                                    <div className='badge-completed'>{results.percentage >= 70 ? ("Тест пройден успешно!") : ("Тест не пройден")}</div>
                                </div>
                                <div className='test-progress'>
                                    <div className="test-progress-label">
                                        <span>Прогресс {results.percentage}%</span>
                                        <span>Попыток сегодня {previousAttempt.attempt}/3</span>
                                    </div>
                                    <ProgressBar progress={results.percentage} />
                                    <div className="test-progress-stats">Правильных ответов {results.correctAnswers} из {results.totalQuestions}</div>
                                </div>
                                <CustomTooltip 
                                    text={getRetryButtonTitle()}
                                    position="top"
                                    width="200px"
                                    delay={200}
                                    disabled={previousAttempt.attempt === 3}
                                >
                                    <button
                                        className="button button-normal button-primary-gradient"
                                        onClick={handleRetry}
                                        disabled={previousAttempt.attempt === 3}
                                        style={{ position: 'relative' }}>
                                        Повторить
                                    </button>
                                </CustomTooltip>
                            </div>) :
                            (<div className="test-content">
                                <div className='test-header'>
                                    <div className='test-title'>
                                        <span>Тест. {test.name}</span>
                                    </div>
                                    <div className='badge-completed'>Проходной балл: <strong>70%</strong></div>
                                </div>
                                <div className='questions-list'>
                                    {questions.map((question, index) => {
                                        const isMultipleCorrect = hasMultipleCorrectAnswers(question.id);
                                        const currentAnswer = userAnswers[question.id];
                                        const isMatching = question.type === 2;
                                        
                                        if (isMatching) {
                                            const pairs = matchingPairs[question.id] || [];
                                            
                                            // ✅ Важно: pairs уже должен быть массивом объектов
                                            // Не нужно дополнительно обрабатывать
                                            return (
                                                <div className="question-content" key={question.id}>
                                                    <span className="question">{index + 1}. {question.question}</span>
                                                    <MatchingQuestion
                                                        question={question}
                                                        pairs={pairs}
                                                        onMatchChange={handleMatchingChange}
                                                        userMatches={matchingUserAnswers[question.id] || {}}
                                                    />
                                                </div>
                                            );
                                        }
                                        
                                        return (
                                            <div className="question-content" key={question.id}>              
                                                <span className="question">{index + 1}. {question.question}</span>

                                                <img 
                                                    src={`${imageBaseUrl}/questions/${question.id}.png`}
                                                    alt="" 
                                                    className="question-img"
                                                    style={{ display: 'block' }}
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                        e.target.onerror = null;
                                                    }}
                                                />
                                                
                                                <div className="answers-list">
                                                    {getAnswersForQuestion(question.id).map((answer) => (
                                                        <label key={answer.id} className={isMultipleCorrect ? "checkbox-label answer-option" : "answer-option"}>
                                                            <input
                                                                type={isMultipleCorrect ? "checkbox" : "radio"}
                                                                name={`question-${question.id}`}
                                                                value={answer.id}
                                                                checked={isMultipleCorrect 
                                                                    ? (Array.isArray(currentAnswer) && currentAnswer.includes(answer.id))
                                                                    : (currentAnswer === answer.id)}
                                                                onChange={() => handleAnswerChange(question.id, answer.id, isMultipleCorrect)}
                                                                className={isMultipleCorrect ? "checkbox-input" : "answer-radio"}
                                                            />
                                                            <span className={isMultipleCorrect ? "checkbox-text" : "answer-text"}>{answer.answer}</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                                
                                {questions.length > 0 && (
                                    <button 
                                        className="button button-normal button-primary-gradient"
                                        onClick={handleSubmit}
                                        disabled={submitting || !isAllQuestionsAnswered()}
                                    >
                                        {submitting ? 'Проверка...' : 'Сдать тест'}
                                    </button>
                                )}

                                {questions.length === 0 && (
                                    <div className="not-found">
                                        В этом тесте пока нет вопросов
                                    </div>
                                )}
                            </div>)
                        }
                    </div>
                    <div className='content-course'>
                        <div className='content-course'>
                            <CourseContent courseId={courseId} lessonId={lessonId}/>
                        </div>
                    </div>
                </div>
            </div>
            <ContentMenuModal 
                isOpen={isMenuOpen}
                onClose={handleCloseMenu}
                courseId={courseId}
                courseName={courseName}
            />
        </div>
    );
};

export default TestPage;