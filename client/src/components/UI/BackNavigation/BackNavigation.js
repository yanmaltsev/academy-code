import React from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../Icon/Icon';
import './BackNavigation.css';

const BackNavigation = ({ 
  text = "Назад", 
  icon = '/images/icons/arrow_back.svg',
  iconWidth = 5,
  iconHeight = 10,
  extra_text = '',
  className = '',
  h1 = '',
  h1_icon = '',
  right_element='',
  onClick,
  ...props 
}) => {

  const handleBack = () => {
    onClick();
  };

  return (
    <div 
      className={`back-navigation ${className}`} 
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleBack();
        }
      }}
      {...props}
    >
      <div className='back-section' onClick={handleBack}>
        <Icon url={icon} width={iconWidth} height={iconHeight} />
        <span className="back-navigation__text">{text}</span>
        {extra_text &&
            <>
                |
                <span className='extra_text'>{extra_text}</span>
            </>
        }
        {right_element  &&
            <div style={{marginLeft: "auto"}}>
                {right_element}
            </div>
        }
      </div>
      {h1 &&
        <div className='h1-section-back'>
          {h1_icon &&
            h1_icon
          }
          <h1 className='h1'>{h1}</h1>
        </div>
      }
    </div>
  );
};

export default BackNavigation;