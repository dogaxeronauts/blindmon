import { useState, useEffect } from "react";
import { validateImageUrl, generateNFTFallbackImage } from "~~/utils/nftUtils";

interface NFTImageProps {
  src?: string;
  alt: string;
  contractAddress: string;
  tokenId: string;
  collectionName?: string;
  className?: string;
  fallbackClassName?: string;
  loadingClassName?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const NFTImage: React.FC<NFTImageProps> = ({
  src,
  alt,
  contractAddress,
  tokenId,
  collectionName,
  className = "",
  fallbackClassName = "",
  loadingClassName = "",
  size = "md",
}) => {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">("loading");
  const [finalSrc, setFinalSrc] = useState<string>("");

  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32",
    xl: "w-48 h-48",
  };

  useEffect(() => {
    const loadImage = async () => {
      setImageState("loading");

      if (!src) {
        // No source provided, use fallback immediately
        setFinalSrc(generateNFTFallbackImage(contractAddress, tokenId, collectionName));
        setImageState("error");
        return;
      }

      try {
        // Validate the image URL
        const isValid = await validateImageUrl(src);
        
        if (isValid) {
          setFinalSrc(src);
          setImageState("loaded");
        } else {
          throw new Error("Invalid image URL");
        }
      } catch (error) {
        console.error("Error loading NFT image:", error);
        setFinalSrc(generateNFTFallbackImage(contractAddress, tokenId, collectionName));
        setImageState("error");
      }
    };

    loadImage();
  }, [src, contractAddress, tokenId, collectionName]);

  const handleImageError = () => {
    if (imageState !== "error") {
      setFinalSrc(generateNFTFallbackImage(contractAddress, tokenId, collectionName));
      setImageState("error");
    }
  };

  const handleImageLoad = () => {
    if (imageState === "loading") {
      setImageState("loaded");
    }
  };

  const baseClasses = `${sizeClasses[size]} object-cover rounded-lg transition-all duration-200`;

  if (imageState === "loading") {
    return (
      <div className={`${baseClasses} ${loadingClassName} bg-base-200 animate-pulse flex items-center justify-center`}>
        <div className="text-xs text-gray-500">⏳</div>
      </div>
    );
  }

  return (
    <img
      src={finalSrc}
      alt={alt}
      className={`${baseClasses} ${imageState === "error" ? fallbackClassName : className}`}
      onError={handleImageError}
      onLoad={handleImageLoad}
      loading="lazy"
    />
  );
};