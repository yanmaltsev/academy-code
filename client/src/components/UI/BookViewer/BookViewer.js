import React, { useState, useEffect, useRef } from 'react';
import HTMLFlipBook from 'react-pageflip';
import * as pdfjsLib from 'pdfjs-dist';
import Icon from '../Icon/Icon';
import './BookViewer.css';

const BookViewer = ({ pdfUrl, bookName, onFullscreen }) => {
    const [numPages, setNumPages] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const flipBookRef = useRef(null);
    const pdfRef = useRef(null);
    const pagesRendered = useRef(new Set());
    const renderTimeoutRef = useRef(null);

    useEffect(() => {
        if (numPages && pdfRef.current) {
            // Небольшая задержка для перерисовки при изменении размеров
            const timer = setTimeout(() => {
                pagesRendered.current.clear();
                renderVisiblePages();
            }, 300);
            
            return () => clearTimeout(timer);
        }
    }, [numPages]);

    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 768);
        };
        
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        // Настраиваем worker
        const workerPath = `${window.location.origin}/pdf.worker.min.js`;
        
        fetch(workerPath, { method: 'HEAD' })
            .then(response => {
                if (response.ok) {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;
                } else {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
                }
            })
            .catch(() => {
                pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
            })
            .finally(() => {
                loadPDFPages();
            });
        
        return () => {
            if (pdfRef.current) {
                pdfRef.current.destroy();
            }
            if (renderTimeoutRef.current) {
                clearTimeout(renderTimeoutRef.current);
            }
        };
    }, [pdfUrl]);

    const loadPDFPages = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const loadingTask = pdfjsLib.getDocument({
                url: pdfUrl,
                useSystemFonts: true,
                cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
                cMapPacked: true,
            });
            
            const pdf = await loadingTask.promise;
            pdfRef.current = pdf;
            setNumPages(pdf.numPages);
            
            setLoading(false);
        } catch (err) {
            console.error('Ошибка загрузки PDF:', err);
            setError(`Не удалось загрузить книгу`);
            setLoading(false);
        }
    };

    // Рендерим страницы после того как flipbook создал DOM элементы
    useEffect(() => {
        if (!numPages || !pdfRef.current) return;
        
        // Небольшая задержка для полной инициализации flipbook
        const timer = setTimeout(() => {
            renderVisiblePages();
        }, 500);
        
        return () => clearTimeout(timer);
    }, [numPages]);

    const renderVisiblePages = () => {
        // Находим все canvas элементы внутри flipbook
        const flipbookElement = document.querySelector('.book-flip');
        if (!flipbookElement) return;
        
        const canvases = flipbookElement.querySelectorAll('.book-page-canvas');
        
        canvases.forEach(canvas => {
            const pageNumber = parseInt(canvas.getAttribute('data-page-number'));
            if (pageNumber && !pagesRendered.current.has(pageNumber)) {
                // Проверяем, видим ли canvas (не скрыт ли его контейнер)
                const isVisible = canvas.offsetParent !== null && 
                                 canvas.offsetWidth > 0 && 
                                 canvas.offsetHeight > 0;
                
                if (isVisible) {
                    renderPageWithRetry(pageNumber, canvas);
                }
            }
        });
    };

    const renderPageWithRetry = async (pageNumber, canvas, retries = 3) => {
        if (pagesRendered.current.has(pageNumber)) return;
        
        for (let i = 0; i < retries; i++) {
            try {
                if (!canvas || !pdfRef.current) return;
                
                // Проверяем, что canvas все еще в DOM и имеет размеры
                if (!document.body.contains(canvas)) {
                    return;
                }
                
                const pageContainer = canvas.closest('.book-page');
                if (!pageContainer) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                    continue;
                }
                
                const containerWidth = pageContainer.clientWidth;
                const containerHeight = pageContainer.clientHeight;
                
                if (containerWidth === 0 || containerHeight === 0) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                    continue;
                }
                
                await renderPage(pageNumber, pdfRef.current, canvas);
                pagesRendered.current.add(pageNumber);
                return;
                
            } catch (error) {
                if (i === retries - 1) {
                    console.error(`Не удалось отрендерить страницу ${pageNumber}`);
                }
                await new Promise(resolve => setTimeout(resolve, 200));
            }
        }
    };

    const renderPage = async (pageNumber, pdf, canvas) => {
        if (!canvas || !pdf) return;

        try {
            const page = await pdf.getPage(pageNumber);
            
            // Получаем размеры контейнера
            const pageContainer = canvas.closest('.book-page');
            const containerWidth = pageContainer.clientWidth;
            const containerHeight = pageContainer.clientHeight;
            
            // Учитываем плотность пикселей экрана (для Retina и 4K)
            const pixelRatio = window.devicePixelRatio || 1;
            
            // Рассчитываем масштаб для чёткого отображения
            const viewport = page.getViewport({ scale: 1 });
            
            // Базовый масштаб для заполнения контейнера
            const scaleX = containerWidth / viewport.width;
            const scaleY = containerHeight / viewport.height;
            const fitScale = Math.min(scaleX, scaleY);
            
            // Увеличиваем масштаб с учётом плотности пикселей
            const scale = Math.max(fitScale * pixelRatio, 2.0);
            
            const scaledViewport = page.getViewport({ scale });
            
            // Устанавливаем реальные размеры canvas (для чёткого рендера)
            canvas.width = scaledViewport.width;
            canvas.height = scaledViewport.height;
            
            // CSS размеры - растягиваем обратно до размеров контейнера
            canvas.style.width = `${containerWidth}px`;
            canvas.style.height = 'auto';
            canvas.style.display = 'block';
            
            const renderContext = {
                canvasContext: canvas.getContext('2d'),
                viewport: scaledViewport,
                background: 'white',
                enableWebGL: true,
            };
            
            await page.render(renderContext).promise;
            
        } catch (error) {
            console.error(`Ошибка рендеринга страницы ${pageNumber}:`, error);
            throw error;
        }
    };

    const handleFlip = (e) => {
        const leftPage = e.data + 1;
        setCurrentPage(leftPage);
        
        // При перелистывании ждем немного, пока flipbook обновит DOM
        if (renderTimeoutRef.current) {
            clearTimeout(renderTimeoutRef.current);
        }
        
        renderTimeoutRef.current = setTimeout(() => {
            renderVisiblePages();
        }, 200);
    };

    const goToPrevPage = () => {
        if (flipBookRef.current && currentPage > 1) {
            flipBookRef.current.pageFlip().flipPrev();
        }
    };

    const goToNextPage = () => {
        if (flipBookRef.current && currentPage < numPages) {
            flipBookRef.current.pageFlip().flipNext();
        }
    };

    const renderPages = () => {
        if (!numPages) return null;
        
        const pages = [];
        for (let i = 1; i <= numPages; i++) {
            pages.push(
                <div key={i} className="book-page" data-page-number={i}>
                    <canvas 
                        id={`page-${i}`}
                        className="book-page-canvas"
                        data-page-number={i}
                    />
                </div>
            );
        }
        return pages;
    };

    if (loading) {
        return (
            <div className="loading">
                Загрузка книги...
            </div>
        );
    }

    if (error) {
        return (
            <div className="book-viewer-error">
                <p>Не удалось загрузить книгу</p>
                <button className='button button-normal button-primary-gradient'
                    onClick={() => window.location.reload()}
                >
                    Попробовать снова
                </button>
            </div>
        );
    }

    return (
        <div className="book-viewer">
            {!isMobile && onFullscreen && (
                <button 
                    className="book-fullscreen-btn"
                    onClick={onFullscreen}
                    title="Открыть на весь экран"
                >
                    <Icon url='/images/icons/fullscreen.svg' width="20" height="20" />
                </button>
            )}
            <div className="book-controls">
                <button 
                    onClick={goToPrevPage} 
                    disabled={currentPage <= 1}
                    className="book-control-btn"
                >
                    <Icon url='/images/icons/arrow_back.svg' width="16" height="16" />
                </button>
                <span className="book-page-counter">
                    {isMobile ? `Страница ${currentPage}` : `Страницы ${currentPage}${currentPage + 1 <= numPages ? `, ${currentPage + 1}` : ''}`} из {numPages}
                </span>
                <button 
                    onClick={goToNextPage} 
                    disabled={isMobile ? (currentPage >= numPages) : ((currentPage >= numPages) || (currentPage + 1 >= numPages && numPages % 2 === 0))}
                    className="book-control-btn"
                >
                    <Icon url='/images/icons/arrow_back.svg' width="16" height="16" />
                </button>
            </div>
            
            <div className="book-container">
                <HTMLFlipBook
                    width={550}
                    height={733}
                    size="stretch"
                    minWidth={315}
                    maxWidth={1000}
                    minHeight={400}
                    maxHeight={1000}
                    drawShadow={true}
                    flippingTime={450}
                    usePortrait={true}
                    startZIndex={0}
                    autoSize={true}
                    maxShadowOpacity={0.25}
                    showCover={false}
                    mobileScrollSupport={true}
                    onFlip={handleFlip}
                    ref={flipBookRef}
                    className="book-flip"
                    useMouseEvents={false}
                >
                    {renderPages()}
                </HTMLFlipBook>
            </div>
        </div>
    );
};

export default BookViewer;