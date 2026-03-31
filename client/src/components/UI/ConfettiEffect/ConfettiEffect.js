// components/UI/ConfettiEffect/ConfettiEffect.jsx
import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';

const ConfettiEffect = ({ active, duration = 3000, onComplete }) => {
    const timeoutRef = useRef(null);

    useEffect(() => {
        if (active) {
            // Базовый салют
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
                startVelocity: 25,
                colors: ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96f0b6']
            });

            // Добавляем второй залп с другой стороны
            setTimeout(() => {
                confetti({
                    particleCount: 100,
                    spread: 100,
                    origin: { y: 0.5, x: 0.3 },
                    startVelocity: 20,
                });
            }, 150);

            setTimeout(() => {
                confetti({
                    particleCount: 100,
                    spread: 100,
                    origin: { y: 0.5, x: 0.7 },
                    startVelocity: 20,
                });
            }, 300);

            timeoutRef.current = setTimeout(() => {
                if (onComplete) onComplete();
            }, duration);
        }

        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [active, duration, onComplete]);

    return null;
};

export default ConfettiEffect;