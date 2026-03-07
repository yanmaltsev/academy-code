import React from 'react';
import './PrivacyPolicyPage.css';

const PrivacyPolicyPage = () => {
    document.title = `Согласие на обработку персональных данных | Академия Автократии`;
    return (
        <div className="page-unauthorized">
            <div className="container-unauthorized">
                <div className="privacy-content">
        
                    <h1 className="privacy-title">
                        Согласие на обработку персональных данных
                    </h1>
        
                    <div className="privacy-text">
                        <p>Я, заполняя форму на сайте https://academy-avtokratiya.ru (далее — «Платформа»), настоящим подтверждаю своё согласие индивидуальному предпринимателю Волкову Константину Геннадьевичу (ИНН 591606625860, ОГРНИП 323595800032733) на обработку моих персональных данных в соответствии с Федеральным законом № 152-ФЗ «О персональных данных».</p>
                    </div>
        
                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">1. Персональные данные, которые могут обрабатываться</h3>
                        <ul>
                            <li>фамилия, имя, отчество;</li>
                            <li>номер телефона;</li>
                            <li>адрес электронной почты;</li>
                            <li>иная информация, которую я добровольно указываю при заполнении профиля или обращении.</li>
                        </ul>
                    </div>

                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">2. Цели обработки данных</h3>
                        <ul>
                            <li>предоставление индивидуальных услуг для обучения</li>
                            <li>осуществление авторизации на платформе;</li>
                            <li>связь со мной по вопросам обращения в поддержку;</li>
                            <li>направление уведомлений об акциях и предложениях.</li>
                        </ul>
                    </div>

                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">3. Действия с данными</h3>
                        <p>Сбор, систематизация, хранение, уточнение, использование, обезличивание, уничтожение.</p>
                    </div>

                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">4. Место хранения данных</h3>
                        <p>Все персональные данные хранятся исключительно на серверах, расположенных на территории Российской Федерации.</p>
                    </div>

                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">5. Срок хранения</h3>
                        <p>До достижения целей обработки или до момента отзыва согласия.</p>
                    </div>

                    <div className="privacy-text">
                        <h3 className="privacy-subtitle">6. Отзыв согласия</h3>
                        <p>Я вправе в любой момент отозвать согласие, направив письменное заявление<br></br>на адрес: Россия, Пермский край, г. Пермь, ул. Бульвар Гагарина, 46, офис 601 или<br></br>на e-mail: pr_volkovauto@mail.ru.</p>
                    </div>

                    <div className="privacy-text" style={{paddingBottom: "0px"}}>
                        <p>Настоящее согласие является добровольным и действует до момента его отзыва.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PrivacyPolicyPage;