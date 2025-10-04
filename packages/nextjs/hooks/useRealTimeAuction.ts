import { useState, useEffect } from "react";
import { usePublicClient } from "wagmi";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";

interface AuctionData {
  auctionId: bigint;
  vaultAddress: string;
  creator: string;
  startingPrice: bigint;
  currentBid: bigint;
  currentBidder: string;
  startTime: bigint;
  endTime: bigint;
  ended: boolean;
  vaultTransferred: boolean;
}

export const useRealTimeAuction = (auctionId: number) => {
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [isEnded, setIsEnded] = useState(false);
  
  const publicClient = usePublicClient();

  // Get auction data with refetch capability
  const { data: auctionData, refetch: refetchAuction } = useScaffoldReadContract({
    contractName: "VaultAuction",
    functionName: "auctions",
    args: [BigInt(auctionId)],
  });

  // Auto-refresh auction data every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchAuction();
    }, 5000);

    return () => clearInterval(interval);
  }, [refetchAuction]);

  // Update countdown timer every second
  useEffect(() => {
    if (!auctionData) return;

    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000);
      const endTime = Number(auctionData.endTime);
      const remaining = endTime - now;

      setTimeRemaining(Math.max(0, remaining));
      setIsEnded(remaining <= 0 || auctionData.ended);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [auctionData]);

  const formatTimeRemaining = () => {
    if (isEnded) return "Ended";
    
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getTimeProgress = () => {
    if (!auctionData) return 0;
    
    const duration = Number(auctionData.endTime) - Number(auctionData.startTime);
    const elapsed = duration - timeRemaining;
    return Math.min(100, (elapsed / duration) * 100);
  };

  return {
    auctionData: auctionData as AuctionData,
    timeRemaining,
    isEnded,
    formatTimeRemaining,
    getTimeProgress,
    refetchAuction
  };
};