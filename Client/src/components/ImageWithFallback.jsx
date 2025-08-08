import { useState } from "react";
import { getDefaultImage } from "@/lib/defaultImages";

const ImageWithFallback = ({
  src,
  alt,
  className = "",
  fallbackType = "user",
  fallbackRole = null,
  ...props
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
  };

  const handleLoad = () => {
    setIsLoading(false);
  };

  const imageSrc =
    hasError || !src ? getDefaultImage(fallbackType, fallbackRole) : src;

  return (
    <div className={`relative ${className}`}>
      <img
        src={imageSrc}
        alt={alt}
        className={`${className} ${isLoading ? "opacity-50" : "opacity-100"} transition-opacity duration-300`}
        onError={handleError}
        onLoad={handleLoad}
        {...props}
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-200 animate-pulse">
          <div className="text-gray-500 text-sm">Loading...</div>
        </div>
      )}
    </div>
  );
};

export default ImageWithFallback;
