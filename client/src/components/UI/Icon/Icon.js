const Icon = ({ url, className, width = 16, height = 16 }) => {
    return (
        <img 
            src={url} 
            className={className}
            width={width}
            height={height}
        />
    );
};

export default Icon;