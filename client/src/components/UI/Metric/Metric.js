import React from 'react';
import Icon from '../Icon/Icon';
import * as pluralize from '../../../utils/pluralize';
import './Metric.css';

const Metric = ({ 
    value, 
    unit,           // 'hour', 'lesson', 'minute', 'question', 'point', 'year'
    iconUrl, 
    iconWidth = '13px', 
    iconHeight = '13px',
    className = '',
    ...props 
}) => {
  
  // Маппинг unit на соответствующую функцию склонения
    const pluralizeFunctions = {
        hour: pluralize.getHoursText,
        lesson: pluralize.getLessonsText,
        minute: pluralize.getMinutesText,
        question: pluralize.getQuestionsText,
        point: pluralize.getPointsText,
        year: () => 'год'
    };

    const pluralizeFn = pluralizeFunctions[unit];
    const unitText = pluralizeFn ? pluralizeFn(value) : unit;

    return (
        <span className={`metric ${className}`} {...props} style={{display: "flex"}}>
            {iconUrl && <Icon url={iconUrl} width={iconWidth} height={iconHeight} />}
            {value} {unitText}
        </span>
    );
};

export default Metric;