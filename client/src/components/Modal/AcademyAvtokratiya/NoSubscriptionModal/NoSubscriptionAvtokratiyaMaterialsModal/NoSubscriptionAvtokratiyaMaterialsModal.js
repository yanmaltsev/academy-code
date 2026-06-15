import React, { useEffect, useState } from 'react';
import './NoSubscriptionAvtokratiyaMaterialsModal.css';
import Icon from '../../../../UI/Icon/Icon';

const NoSubscriptionAvtokratiyaMaterialsModal = ({ isOpen, onClose, onConfirm, type = 'Материал', materialsData = null }) => {
    const [materialsInfo, setMaterialsInfo] = useState(null);
    const [isLprOrExpert, setIsLprOrExpert] = useState(false);
    
    useEffect(() => {
        if (isOpen && materialsData) {
            setMaterialsInfo(materialsData);
        }
    }, [isOpen, materialsData]);

    useEffect(() => {
        const checkUserRole = () => {
            try {
                const userData = localStorage.getItem('user');
                if (userData) {
                    const user = JSON.parse(userData);
                    const hasLprOrExpert = user?.positions?.some(position => 
                        position?.name === 'lpr' || position?.name === 'expert'
                    );
                    setIsLprOrExpert(hasLprOrExpert || false);
                }
            } catch (error) {
                console.error('Ошибка проверки роли пользователя:', error);
                setIsLprOrExpert(false);
            }
        };
        
        if (isOpen) {
            checkUserRole();
        }
    }, [isOpen]);

    if (!isOpen) return null;

    // Функция для получения склонения "урок/урока/уроков"
    const getLessonsWord = (count) => {
        if (!count) return 'уроков';
        if (count % 10 === 1 && count % 100 !== 11) return 'урок';
        if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20)) return 'урока';
        return 'уроков';
    };

    // Функция для получения склонения "курс/курса/курсов"
    const getCoursesWord = (count) => {
        if (!count) return 'курсов';
        if (count % 10 === 1 && count % 100 !== 11) return 'курс';
        if (count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20)) return 'курса';
        return 'курсов';
    };

    // Статистика полного доступа
    const totalCourses = materialsInfo?.totalCourses;
    const totalLessonsAllCourses = materialsInfo?.totalLessonsAllCourses;
    const price = 5000;

    return (
        <div className="modal-overlay" onMouseDown={onClose}>
            <div className="modal-content modal-large" onMouseDown={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2 className="modal-title">Продолжить обучение</h2>
                    <button className="close-button" onClick={onClose}>
                        <Icon width="30px" height="30px" url='/images/icons/close.svg'/>
                    </button>
                </div>

                <div className="modal-body">
                    {/* Преимущества полного доступа */}
                    <div className="no-subscription-modal-full-access-benefits" style={{marginTop:"0px"}}>
                        <span>{type} {type === 'Лекция' ? 'закрыта' : 'закрыт'}. Оформите подписку, чтобы посмотреть все материалы в этом разделе.</span>
                        <br></br>
                        Полный доступ открывает:
                        {totalCourses && (<span> {totalCourses} {getCoursesWord(totalCourses)} · </span>)}
                        {totalLessonsAllCourses && (<span> {totalLessonsAllCourses} {getLessonsWord(totalLessonsAllCourses)} · </span>)}
                        <span> материалы Автократии ·</span>
                        <span> живые эфиры с экспертами ·</span>
                        <span> работу с командой ·</span>
                        <span> работу с документами</span>
                    </div>

                    <div className="no-subscription-modal-pricing-section">
                        {isLprOrExpert ? (
                            <>
                                <div className="price">{price.toLocaleString()} ₽/мес</div>
                                <button className="button button-normal button-primary-gradient" onClick={onConfirm}>
                                    Открыть полный доступ
                                </button>
                            </>)
                            : (
                                <span>Для получения доступа обратитесь к вашему руководителю</span>
                            )
                        }
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NoSubscriptionAvtokratiyaMaterialsModal;