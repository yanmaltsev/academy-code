import React from 'react';
import './CircularProgress.css';

const CircularProgress = ({ 
  progress, 
  size = 80, 
  strokeWidth = 8, 
  progressColor = '#2E2E2E',
  backgroundColor = '#EDEEF0',
  textColor = 'var(--text-dark)',
  centerColor = 'white',
  showPercentage = true,
  centerCircle = true,
  fontSize = '14px',
  fontWeight = '600',
  isGradient = false,
  centerImage = null,
  imageSize = 40,
  imageAlt = 'center icon'
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const centerRadius = radius - strokeWidth / 2;

  const gradientId = `gradient-${Math.random().toString(36).substr(2, 9)}`;

  return (
    <div className="circular-progress-container" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="circular-progress-svg">
        {/* Определяем градиент, если нужно */}
        {isGradient && (
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEC700" />
              <stop offset="100%" stopColor="#BE7C00" />
            </linearGradient>
          </defs>
        )}
        
        {/* Фоновый круг */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        
        {/* Центральный круг (только если нет изображения) */}
        {centerCircle && !centerImage && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={centerRadius}
            fill={centerColor}
          />
        )}
        
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isGradient ? `url(#${gradientId})` : progressColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap='round'
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      
      {/* Изображение в центре (если передано) */}
      {centerImage && (
        <div className="circular-progress-image-container">
          <img 
            src={centerImage}
            alt={imageAlt}
            width={imageSize}
            height={imageSize}
            className="circular-progress-center-image"
          />
        </div>
      )}
      
      {/* Процент (показывается если нет изображения или showPercentage=true) */}
      {showPercentage && !centerImage && (
        <div className="circular-progress-text" style={{ color: textColor }}>
          <span 
            className="circular-progress-percent" 
            style={{ fontSize, fontWeight }}
          >
            {Math.round(progress)}%
          </span>
        </div>
      )}
      
      {/* Процент поверх изображения (если нужно) */}
      {showPercentage && centerImage && (
        <div className="circular-progress-text-overlay" style={{ color: textColor }}>
          <span 
            className="circular-progress-percent" 
            style={{ fontSize: '12px', fontWeight }}
          >
            {Math.round(progress)}%
          </span>
        </div>
      )}
    </div>
  );
};

export default CircularProgress;