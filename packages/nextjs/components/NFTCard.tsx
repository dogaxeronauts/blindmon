"use client";

import { useState } from "react";
import { NFTImage } from "./NFTImage";
import { UserNFT } from "~~/utils/nftUtils";

interface NFTCardProps {
  nft: UserNFT;
  isSelected: boolean;
  onSelect: () => void;
  probability: number;
  onProbabilityChange: (value: number) => void;
}

export const NFTCard = ({ nft, isSelected, onSelect, probability, onProbabilityChange }: NFTCardProps) => {
  const [localProbability, setLocalProbability] = useState(probability);

  const handleProbabilityChange = (value: number) => {
    setLocalProbability(value);
    onProbabilityChange(value);
  };

  const getRarityColor = (prob: number) => {
    if (prob >= 50) return "text-gray-500"; // Common
    if (prob >= 20) return "text-blue-500"; // Uncommon  
    if (prob >= 5) return "text-purple-500"; // Rare
    if (prob >= 1) return "text-orange-500"; // Epic
    return "text-red-500"; // Legendary
  };

  const getRarityBadge = (prob: number) => {
    if (prob >= 50) return "Common";
    if (prob >= 20) return "Uncommon";
    if (prob >= 5) return "Rare";
    if (prob >= 1) return "Epic";
    return "Legendary";
  };

  return (
    <div className={`bg-base-100 rounded-xl border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 cursor-pointer ${
      isSelected 
        ? 'border-primary shadow-lg shadow-primary/20 bg-primary/5' 
        : 'border-base-300 hover:border-primary/50'
    }`}>
      {/* NFT Image */}
      <div className="relative p-3 pb-0">
        <div className="relative overflow-hidden rounded-lg">
          <NFTImage
            src={nft.imageUrl}
            alt={nft.name || `NFT #${nft.tokenId}`}
            contractAddress={nft.contractAddress}
            tokenId={nft.tokenId}
            collectionName={nft.collectionName}
            size="lg"
            className="w-full h-40 object-cover transition-transform duration-300 hover:scale-105"
          />
          
          {/* Loading Overlay */}
          {nft.isLoading && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-lg">
              <span className="loading loading-spinner loading-md text-white"></span>
            </div>
          )}
          
          {/* Selection Overlay */}
          {isSelected && (
            <div className="absolute top-2 right-2">
              <div className="bg-primary text-primary-content rounded-full p-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* NFT Info */}
      <div className="p-3 space-y-3">
        {/* Name and Collection */}
        <div>
          <h4 className="font-bold text-sm truncate" title={nft.name}>
            {nft.name || `NFT #${nft.tokenId}`}
          </h4>
          {nft.collectionName && (
            <p className="text-xs text-gray-500 truncate" title={nft.collectionName}>
              {nft.collectionName}
            </p>
          )}
          <div className="text-xs text-gray-600 font-mono">
            #{nft.tokenId}
          </div>
        </div>
        
        {/* Probability Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-gray-600">Drop Rate</label>
            <span className={`text-xs font-bold ${getRarityColor(localProbability)}`}>
              {getRarityBadge(localProbability)}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="1"
              max="50"
              value={localProbability}
              onChange={(e) => handleProbabilityChange(Number(e.target.value))}
              className="range range-primary range-xs flex-1"
            />
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="1"
                max="100"
                value={localProbability}
                onChange={(e) => handleProbabilityChange(Number(e.target.value) || 1)}
                className="input input-bordered input-xs w-12 text-xs text-center"
              />
              <span className="text-xs">%</span>
            </div>
          </div>
        </div>
        
        {/* Select Button */}
        <button
          onClick={onSelect}
          className={`btn btn-sm w-full transition-all duration-200 ${
            isSelected 
              ? 'btn-success text-success-content' 
              : 'btn-primary btn-outline hover:btn-primary'
          }`}
          disabled={isSelected}
        >
          {isSelected ? (
            <>
              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Selected
            </>
          ) : (
            <>
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Add to Vault
            </>
          )}
        </button>
      </div>
    </div>
  );
};