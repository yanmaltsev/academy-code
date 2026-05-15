import React, { useEffect, useCallback, useRef, useState } from 'react';
import HTMLFlipBook from 'react-pageflip';
import * as pdfjsLib from 'pdfjs-dist';
import Icon from '../../../UI/Icon/Icon';
import './FullscreenBookModal.css';

const FullscreenBookModal = ({ pdfUrl, bookName, isOpen, onClose }) => {
    const [numPages, setNumPages] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const flipBookRef = useRef(null);
    const pdfRef = useRef(null);
    const pagesRendered = useRef(new Set());
    const renderTimeoutRef = useRef(null);
    const containerRef = useRef(null);

    const handleKeyDown = useCallback((e) => {
        if (e.key === 'Escape') {
            onClose();
        }
    }, [onClose]);

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';
            
            // Сбрасываем состояние при открытии
            setLoading(true);
            setError(null);
            setNumPages(null);
            setCurrentPage(1);
            pagesRendered.current.clear();
            
            // Загружаем PDF
            loadPDF();
        }
        
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
            if (pdfRef.current) {
                pdfRef.current.destroy();
            }
        };
    }, [isOpen, pdfUrl]);

    const loadPDF = async () => {
        try {
            const workerPath = `${window.location.origin}/pdf.worker.min.js`;
            
            try {
                const response = await fetch(workerPath, { method: 'HEAD' });
                if (response.ok) {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;
                } else {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
                }
            } catch {
                pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;
            }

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
            setError('Не удалось загрузить книгу');
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!numPages || !pdfRef.current) return;
        
        const timer = setTimeout(() => {
            renderVisiblePages();
        }, 500);
        
        return () => clearTimeout(timer);
    }, [numPages]);

    const renderVisiblePages = () => {
        const flipbookElement = document.querySelector('.fullscreen-book-flip');
        if (!flipbookElement) return;
        
        const canvases = flipbookElement.querySelectorAll('.fullscreen-page-canvas');
        
        canvases.forEach(canvas => {
            const pageNumber = parseInt(canvas.getAttribute('data-page-number'));
            if (pageNumber && !pagesRendered.current.has(pageNumber)) {
                renderPageWithRetry(pageNumber, canvas);
            }
        });
    };

    const renderPageWithRetry = async (pageNumber, canvas, retries = 5) => {
        if (pagesRendered.current.has(pageNumber)) return;
        
        for (let i = 0; i < retries; i++) {
            try {
                if (!canvas || !pdfRef.current) return;
                
                if (!document.body.contains(canvas)) return;
                
                const pageContainer = canvas.closest('.fullscreen-book-page');
                if (!pageContainer) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                    continue;
                }
                
                const containerWidth = pageContainer.clientWidth;
                const containerHeight = pageContainer.clientHeight;
                
                if (containerWidth === 0 || containerHeight === 0) {
                    await new Promise(resolve => setTimeout(resolve, 200));
                    continue;
                }
                
                await renderPage(pageNumber, pdfRef.current, canvas);
                pagesRendered.current.add(pageNumber);
                return;
                
            } catch (error) {
                console.error(`Попытка ${i + 1} для страницы ${pageNumber}:`, error);
                if (i === retries - 1) {
                    console.error(`Не удалось отрендерить страницу ${pageNumber}`);
                }
                await new Promise(resolve => setTimeout(resolve, 300));
            }
        }
    };

    const renderPage = async (pageNumber, pdf, canvas) => {
        if (!canvas || !pdf) return;

        try {
            const page = await pdf.getPage(pageNumber);
            
            const pageContainer = canvas.closest('.fullscreen-book-page');
            const containerWidth = pageContainer.clientWidth;
            const containerHeight = pageContainer.clientHeight;
            
            const pixelRatio = window.devicePixelRatio || 1;
            const viewport = page.getViewport({ scale: 1 });
            
            const scaleX = containerWidth / viewport.width;
            const scaleY = containerHeight / viewport.height;
            const fitScale = Math.min(scaleX, scaleY);
            
            const scale = Math.max(fitScale * pixelRatio, 2.0);
            
            const scaledViewport = page.getViewport({ scale });
            
            canvas.width = scaledViewport.width;
            canvas.height = scaledViewport.height;
            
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
                <div key={i} className="fullscreen-book-page" data-page-number={i}>
                    <canvas 
                        id={`fullscreen-page-${i}`}
                        className="fullscreen-page-canvas"
                        data-page-number={i}
                    />
                </div>
            );
        }
        return pages;
    };

    if (!isOpen) return null;

    return (
        <div className="fullscreen-book-overlay" onClick={onClose}>
            <div className="fullscreen-book-content" onClick={e => e.stopPropagation()}>
                <div className="fullscreen-book-header">
                    <h2 className="fullscreen-book-title">{bookName}</h2>
                    <button className="fullscreen-book-close" onClick={onClose}>
                        <Icon url='/images/icons/close.svg' width="40" height="40" />
                    </button>
                </div>
                
                <div className="fullscreen-book-viewer" ref={containerRef}>
                    {loading && (
                        <div className="fullscreen-book-loading">
                            Загрузка книги...
                        </div>
                    )}
                    
                    {error && (
                        <div className="fullscreen-book-error">
                            <p>{error}</p>
                        </div>
                    )}
                    
                    {!loading && !error && numPages && (
                        <>
                            <div className="fullscreen-book-controls">
                                <button 
                                    onClick={goToPrevPage} 
                                    disabled={currentPage <= 1}
                                    className="fullscreen-control-btn"
                                >
                                    <Icon url='/images/icons/arrow_back.svg' width="16" height="16" />
                                </button>
                                <span className="fullscreen-page-counter">
                                    Страницы {currentPage}{currentPage + 1 <= numPages ? `, ${currentPage + 1}` : ''} из {numPages}
                                </span>
                                <button 
                                    onClick={goToNextPage} 
                                    disabled={currentPage >= numPages || (currentPage + 1 >= numPages && numPages % 2 === 0)}
                                    className="fullscreen-control-btn"
                                >
                                    <Icon url='/images/icons/arrow_back.svg' width="16" height="16" />
                                </button>
                            </div>
                            
                            <div className="fullscreen-book-container">
                                <HTMLFlipBook
                                    width={550}
                                    height={733}
                                    size="stretch"
                                    minWidth={400}
                                    maxWidth={1200}
                                    minHeight={500}
                                    maxHeight={1200}
                                    drawShadow={true}
                                    flippingTime={450}
                                    usePortrait={true}
                                    startZIndex={0}
                                    autoSize={true}
                                    maxShadowOpacity={0.25}
                                    showCover={false}
                                    mobileScrollSupport={false}
                                    onFlip={handleFlip}
                                    ref={flipBookRef}
                                    className="fullscreen-book-flip"
                                    useMouseEvents={false}
                                >
                                    {renderPages()}
                                </HTMLFlipBook>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FullscreenBookModal;