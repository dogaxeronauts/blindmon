"use client";

import { useState } from "react";
import { useScaffoldWriteContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { formatEther } from "viem";
import { VaultDetails } from "./VaultDetails";

export const AuctionList = () => {
  const { address } = useAccount();
  const [bidAmount, setBidAmount] = useState("");
  const [selectedAuction, setSelectedAuction] = useState<number | null>(null);
  const [selectedVaultAddress, setSelectedVaultAddress] = useState<string>("");
  const [showVaultDetails, setShowVaultDetails] = useState(false);

  const { data: activeAuctions, refetch: refetchAuctions } = useScaffoldReadContract({
    contractName: "VaultAuction",
    functionName: "getActiveAuctions",
  });

  const { writeContractAsync: placeBid } = useScaffoldWriteContract("VaultAuction");

  const { writeContractAsync: endAuction } = useScaffoldWriteContract("VaultAuction");

  const handlePlaceBid = async (auctionId: number) => {
    if (!bidAmount || !address) return;
    
    try {
      await placeBid({
        functionName: "placeBid",
        args: [BigInt(auctionId)],
        value: parseEther(bidAmount),
      });
      setBidAmount("");
      setSelectedAuction(null);
      refetchAuctions();
      console.log("Bid placed successfully!");
    } catch (error) {
      console.error("Error placing bid:", error);
    }
  };

  const handleEndAuction = async (auctionId: number) => {
    try {
      await endAuction({
        functionName: "endAuction",
        args: [BigInt(auctionId)],
      });
      refetchAuctions();
      console.log("Auction ended successfully!");
    } catch (error) {
      console.error("Error ending auction:", error);
    }
  };

  const isAuctionEnded = (endTime: bigint) => {
    return Date.now() / 1000 > Number(endTime);
  };

  const getTimeRemaining = (endTime: bigint) => {
    const remaining = Number(endTime) - Date.now() / 1000;
    if (remaining <= 0) return "Ended";
    
    const minutes = Math.floor(remaining / 60);
    const seconds = Math.floor(remaining % 60);
    return `${minutes}m ${seconds}s`;
  };

  return (
    <div className="bg-base-100 border-base-300 border shadow-md shadow-secondary rounded-3xl px-6 lg:px-8 mb-6 space-y-1 py-4">
      <div className="flex">
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold">🏆 Active Auctions</h2>
            <p className="text-sm text-gray-600">
              Place bids on NFT vaults. Each auction lasts 10 minutes.
            </p>
          </div>

          <div className="grid gap-4">
            {activeAuctions && activeAuctions.length > 0 ? (
              activeAuctions.map((auction: any, index: number) => (
                <div key={index} className="border rounded-lg p-4 bg-base-200 hover:bg-base-300 transition-all">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">🎁 Vault #{auction.auctionId?.toString()}</h3>
                      <div className="text-sm text-gray-600 mb-1">Vault Address:</div>
                      <Address address={auction.vaultAddress} size="sm" />
                      <div className="text-sm text-gray-600 mt-1">Creator:</div>
                      <Address address={auction.creator} size="sm" />
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-600">⏱️ Time Remaining</div>
                      <div className="font-bold text-lg text-primary">{getTimeRemaining(auction.endTime)}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-base-100 rounded">
                    <div>
                      <div className="text-sm text-gray-600">💰 Starting Price</div>
                      <div className="font-bold text-lg">{formatEther(auction.startingPrice)} ETH</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-600">🏆 Current Bid</div>
                      <div className="font-bold text-lg text-success">
                        {auction.currentBid > 0 ? `${formatEther(auction.currentBid)} ETH` : "No bids yet"} 
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setSelectedVaultAddress(auction.vaultAddress);
                        setShowVaultDetails(true);
                      }}
                    >
                      🔍 View Vault Contents
                    </button>
                  </div>

                  {auction.currentBidder && auction.currentBidder !== "0x0000000000000000000000000000000000000000" && (
                    <div className="mb-4 p-2 bg-success/10 rounded">
                      <div className="text-sm text-gray-600">🥇 Leading Bidder</div>
                      <Address address={auction.currentBidder} size="sm" />
                      {auction.currentBidder.toLowerCase() === address?.toLowerCase() && (
                        <span className="badge badge-success ml-2">You're winning!</span>
                      )}
                    </div>
                  )}

                  {!isAuctionEnded(auction.endTime) ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="number"
                          step="0.001"
                          placeholder={`Min: ${auction.currentBid > 0 ? 
                            (Number(formatEther(auction.currentBid)) + 0.001).toFixed(3) : 
                            formatEther(auction.startingPrice)} ETH`}
                          className="input input-bordered flex-1"
                          value={selectedAuction === Number(auction.auctionId) ? bidAmount : ""}
                          onChange={(e) => {
                            setBidAmount(e.target.value);
                            setSelectedAuction(Number(auction.auctionId));
                          }}
                        />
                        <button
                          className="btn btn-primary px-6"
                          onClick={() => handlePlaceBid(Number(auction.auctionId))}
                          disabled={!bidAmount || !address || 
                            parseFloat(bidAmount) <= (auction.currentBid > 0 ? 
                              Number(formatEther(auction.currentBid)) : 
                              Number(formatEther(auction.startingPrice)) - 0.001)}
                        >
                          🔥 Place Bid
                        </button>
                      </div>
                      <div className="text-xs text-gray-500 text-center">
                        💡 Tip: Higher bids have better chances. Each bid is a blockchain transaction.
                      </div>
                    </div>
                  ) : (
                    <button
                      className="btn btn-secondary w-full"
                      onClick={() => handleEndAuction(Number(auction.auctionId))}
                    >
                      🏁 End Auction & Transfer Vault
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                No active auctions at the moment
              </div>
            )}
          </div>
        </div>
      </div>

      {/* VaultDetails Modal */}
      <VaultDetails
        vaultAddress={selectedVaultAddress}
        isOpen={showVaultDetails}
        onClose={() => setShowVaultDetails(false)}
      />
    </div>
  );
};

// Helper function to parse ether
function parseEther(value: string): bigint {
  return BigInt(Math.floor(parseFloat(value) * 1e18));
}