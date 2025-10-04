"use client";

import { useRealTimeAuction } from "~~/hooks/useRealTimeAuction";
import { formatEther, parseEther } from "viem";
import { useState } from "react";
import { useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";

interface AuctionCardProps {
  auctionId: number;
  vaultAddress: string;
  onVaultDetailsClick: (vaultAddress: string) => void;
  onRefreshAll: () => void;
}

export const AuctionCard = ({ auctionId, vaultAddress, onVaultDetailsClick, onRefreshAll }: AuctionCardProps) => {
  const { address } = useAccount();
  const [bidAmount, setBidAmount] = useState("");
  const [isPlacingBid, setIsPlacingBid] = useState(false);
  
  const { auctionData, timeRemaining, isEnded, formatTimeRemaining, getTimeProgress } = useRealTimeAuction(auctionId);
  
  const { writeContractAsync: placeBid } = useScaffoldWriteContract("VaultAuction");
  const { writeContractAsync: endAuction } = useScaffoldWriteContract("VaultAuction");

  const handlePlaceBid = async () => {
    if (!bidAmount || !address || isEnded) return;
    
    setIsPlacingBid(true);
    try {
      await placeBid({
        functionName: "placeBid",
        args: [BigInt(auctionId)],
        value: parseEther(bidAmount),
      });
      setBidAmount("");
      onRefreshAll();
      console.log("Bid placed successfully!");
    } catch (error) {
      console.error("Error placing bid:", error);
    } finally {
      setIsPlacingBid(false);
    }
  };

  const handleEndAuction = async () => {
    try {
      await endAuction({
        functionName: "endAuction",
        args: [BigInt(auctionId)],
      });
      onRefreshAll();
      console.log("Auction ended successfully!");
    } catch (error) {
      console.error("Error ending auction:", error);
    }
  };

  if (!auctionData) {
    return (
      <div className="border rounded-lg p-4 bg-base-200 animate-pulse">
        <div className="h-4 bg-base-300 rounded w-3/4 mb-2"></div>
        <div className="h-3 bg-base-300 rounded w-1/2"></div>
      </div>
    );
  }

  const isWinning = auctionData.currentBidder?.toLowerCase() === address?.toLowerCase();
  const minBidAmount = auctionData.currentBid > 0n 
    ? formatEther(auctionData.currentBid + parseEther("0.001"))
    : formatEther(auctionData.startingPrice);

  return (
    <div className={`border rounded-lg p-4 transition-all ${
      isWinning ? 'bg-success/10 border-success' : 'bg-base-200 hover:bg-base-300'
    }`}>
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-lg flex items-center gap-2">
            🎁 Vault #{auctionId}
            {isWinning && <span className="badge badge-success badge-sm">You're Winning!</span>}
          </h3>
          <div className="text-sm text-gray-600 mb-1">Vault Address:</div>
          <Address address={vaultAddress} size="sm" />
          <button
            className="btn btn-xs btn-outline mt-1"
            onClick={() => onVaultDetailsClick(vaultAddress)}
          >
            🔍 View Contents
          </button>
        </div>
        
        <div className="text-right">
          <div className="text-sm text-gray-600">Current Bid</div>
          <div className="font-bold text-lg">
            {auctionData.currentBid > 0n ? formatEther(auctionData.currentBid) : formatEther(auctionData.startingPrice)} ETH
          </div>
          {auctionData.currentBidder !== "0x0000000000000000000000000000000000000000" && (
            <div className="text-xs text-gray-500">
              <Address address={auctionData.currentBidder} size="xs" />
            </div>
          )}
        </div>
      </div>

      {/* Timer */}
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1">
          <span>Time Remaining</span>
          <span className={`font-mono font-bold ${isEnded ? 'text-error' : timeRemaining < 60 ? 'text-warning' : 'text-success'}`}>
            {formatTimeRemaining()}
          </span>
        </div>
        <div className="w-full bg-base-300 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-1000 ${
              isEnded ? 'bg-error' : timeRemaining < 60 ? 'bg-warning' : 'bg-success'
            }`}
            style={{ width: `${getTimeProgress()}%` }}
          />
        </div>
      </div>

      {/* Bidding Section */}
      {!isEnded ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <input
                type="number"
                step="0.001"
                min={minBidAmount}
                placeholder={`Min: ${minBidAmount} ETH`}
                className="input input-bordered w-full input-sm"
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
              />
            </div>
            <button
              className={`btn btn-primary btn-sm ${isPlacingBid ? "loading" : ""}`}
              onClick={handlePlaceBid}
              disabled={!bidAmount || !address || isPlacingBid || parseFloat(bidAmount) < parseFloat(minBidAmount)}
            >
              {isPlacingBid ? "Placing..." : "Place Bid"}
            </button>
          </div>
          <div className="text-xs text-gray-500">
            Minimum bid: {minBidAmount} ETH
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="alert alert-info">
            <span>🏁 Auction Ended!</span>
          </div>
          {auctionData.currentBidder !== "0x0000000000000000000000000000000000000000" ? (
            <div className="text-center">
              <div className="text-sm text-gray-600">Winner:</div>
              <Address address={auctionData.currentBidder} />
              <div className="text-sm text-gray-600 mt-1">
                Winning bid: <span className="font-bold">{formatEther(auctionData.currentBid)} ETH</span>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              No bids were placed
            </div>
          )}
          
          {/* End auction button for vault owner or contract owner */}
          {(auctionData.creator?.toLowerCase() === address?.toLowerCase()) && (
            <button
              className="btn btn-secondary btn-sm w-full"
              onClick={handleEndAuction}
            >
              End Auction & Transfer Vault
            </button>
          )}
        </div>
      )}
    </div>
  );
};