import React, { useState, useRef, useEffect } from 'react';
import './AudioPlayer.css';
import Icon from '../Icon/Icon';

const AudioPlayer = ({ audioUrl }) => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [prevVolume, setPrevVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [showVolumeSlider, setShowVolumeSlider] = useState(false);
    
    const audioRef = useRef(null);
    const volumeTimeoutRef = useRef(null);

    const formatTime = (time) => {
        if (isNaN(time)) return '0:00';
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    };

    const togglePlay = () => {
        if (audioRef.current) {
            if (isPlaying) {
                audioRef.current.pause();
            } else {
                audioRef.current.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
        }
    };

    const handleLoadedMetadata = () => {
        if (audioRef.current) {
            setDuration(audioRef.current.duration);
            audioRef.current.volume = volume;
            audioRef.current.playbackRate = playbackRate;
        }
    };

    const handleSeek = (e) => {
        const newTime = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = newTime;
            setCurrentTime(newTime);
        }
    };

    const handleVolumeChange = (e) => {
        const newVolume = parseFloat(e.target.value);
        setVolume(newVolume);
        if (audioRef.current) {
            audioRef.current.volume = newVolume;
        }
        setIsMuted(newVolume === 0);
        if (newVolume > 0) {
            setPrevVolume(newVolume);
        }
    };

    const toggleMute = () => {
        if (audioRef.current) {
            if (isMuted) {
                const newVolume = prevVolume > 0 ? prevVolume : 0.5;
                audioRef.current.volume = newVolume;
                setVolume(newVolume);
                setIsMuted(false);
            } else {
                setPrevVolume(volume);
                audioRef.current.volume = 0;
                setVolume(0);
                setIsMuted(true);
            }
        }
    };

    const handlePlaybackRateChange = () => {
        let newRate;
        if (playbackRate === 1) {
            newRate = 1.5;
        } else if (playbackRate === 1.5) {
            newRate = 2;
        } else {
            newRate = 1;
        }
        setPlaybackRate(newRate);
        if (audioRef.current) {
            audioRef.current.playbackRate = newRate;
        }
    };

    const handleMouseEnterVolume = () => {
        if (volumeTimeoutRef.current) {
            clearTimeout(volumeTimeoutRef.current);
        }
        setShowVolumeSlider(true);
    };

    const handleMouseLeaveVolume = () => {
        volumeTimeoutRef.current = setTimeout(() => {
            setShowVolumeSlider(false);
        }, 300);
    };

    const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
    const volumePercent = volume * 100;

    useEffect(() => {
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
            }
            if (volumeTimeoutRef.current) {
                clearTimeout(volumeTimeoutRef.current);
            }
        };
    }, []);

    return (
        <div className="audio-player-component">
            <audio
                ref={audioRef}
                src={audioUrl}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onEnded={handleEnded}
            />

            <img className='sound_image' src='/images/icons/audio/sound_image.svg'></img>
            
            <div className="player-controls">
                {/* Круглая кнопка воспроизведения */}
                <div onClick={togglePlay} className='play_pause'>
                    {isPlaying ? (
                        <Icon url='/images/icons/audio/pause_black.svg' width="16px" height="16px"/>
                    ) : (
                        <Icon url='/images/icons/audio/play_black.svg' width="16px" height="16px"/>
                    )}
                </div>

                <div className="time-display">
                    <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
                </div>
                
                {/* Прогресс-бар */}
                <div className="progress-container">
                    <div className="progress-bar-bg">
                        <div 
                            className="progress-bar-fill" 
                            style={{ width: `${progressPercent}%` }}
                        />
                        <input
                            type="range"
                            className="seek-slider"
                            min="0"
                            max={duration || 0}
                            value={currentTime}
                            onChange={handleSeek}
                        />
                    </div>
                </div>

                <div 
                    className="volume-wrapper"
                    onMouseEnter={handleMouseEnterVolume}
                    onMouseLeave={handleMouseLeaveVolume}
                >
                    <button className="volume-button" onClick={toggleMute}>
                        <Icon url='/images/icons/audio/sound.svg'/>
                    </button>
                    
                    {showVolumeSlider && (
                        <div className="volume-slider-vertical">
                            <div className="volume-bar-bg-vertical">
                                <div 
                                    className="volume-bar-fill-vertical" 
                                    style={{ height: `${volumePercent}%` }}
                                />
                                <input
                                    type="range"
                                    className="volume-slider-vertical-input"
                                    min="0"
                                    max="1"
                                    step="0.01"
                                    value={volume}
                                    onChange={handleVolumeChange}
                                    orient="vertical"
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Переключатель скорости */}
                <button className="speed-button" onClick={handlePlaybackRateChange}>
                    {playbackRate === 1 ? '1x' : playbackRate === 1.5 ? '1.5x' : '2x'}
                </button>
            </div>
        </div>
    );
};

export default AudioPlayer;