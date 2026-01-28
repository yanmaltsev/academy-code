import React, { useState, useRef } from 'react';
import './CustomTooltip.css';

const CustomTooltip = ({ 
    text, 
    children, 
    position = 'top',
    width = '250px'
}) => {
    const [visible, setVisible] = useState(false);
    const wrapperRef = useRef(null);
    const tooltipRef = useRef(null);

    const handleMouseEnter = () => {
        if (text && text.trim() !== '') {
            setVisible(true);
        }
    };

    const handleMouseLeave = () => {
        setVisible(false);
    };

    // Функция для расчета позиции стрелки
    const getArrowPosition = () => {
        switch(position) {
            case 'top': return 'bottom';
            case 'bottom': return 'top';
            case 'left': return 'right';
            case 'right': return 'left';
            default: return 'bottom';
        }
    };

    return (
        <div 
            ref={wrapperRef}
            className="custom-tooltip-container"
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{ display: 'inline-block', position: 'relative' }}
        >
            {children}
            
            {visible && text && (
                <div 
                    ref={tooltipRef}
                    className={`custom-tooltip custom-tooltip-${position}`}
                    style={{ width }}
                    role="tooltip"
                >
                    <div className="tooltip-content">
                        {text}
                    </div>
                    <div className={`tooltip-arrow arrow-${getArrowPosition()}`} />
                </div>
            )}
        </div>
    );
};

export default CustomTooltip;