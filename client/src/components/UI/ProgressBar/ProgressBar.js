import React from 'react';
import './ProgressBar.css';

const ProgressBar = ({ progress, earned_scores, total_scores, height = 8}) => {
  return (
    <div className="progress-bar-wrapper">
        {(earned_scores !== undefined && total_scores !== undefined) && (
            <div className='progress-bar-scores'>
                <span>Пройдено {progress}%</span>
                <span>{earned_scores}/{total_scores}</span>
            </div>
        )} 
        <div className="progress-bar-container" style={{ height: `${height}px` }}>
            <div 
            className="progress-bar-fill"
            style={{ width: `${progress}%` }}
            />
        </div>
    </div>
  );
};

export default ProgressBar;