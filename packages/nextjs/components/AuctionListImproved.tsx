"use client";

import { useState, useEffect } from "react";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { VaultDetails } from "./VaultDetails";
import { AuctionCard } from "./AuctionCard";

export const AuctionList = () => {
  const [selectedVaultAddress, setSelectedVaultAddress] = useState<string>("");
  const [showVaultDetails, setShowVaultDetails] = useState(false);

  const { data: activeAuctions, refetch: refetchAuctions } = useScaffoldReadContract({
    contractName: "VaultAuction",
    functionName: "getActiveAuctions",
  });

  // Auto-refresh auctions every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      refetchAuctions();
    }, 30000);

    return () => clearInterval(interval);
  }, [refetchAuctions]);

  const openVaultDetails = (vaultAddress: string) => {
    setSelectedVaultAddress(vaultAddress);
    setShowVaultDetails(true);
  };

  return (
    <>
      <div className="bg-base-100 border-base-300 border shadow-md shadow-secondary rounded-3xl px-6 lg:px-8 mb-6 space-y-1 py-4">
        <div className="flex">
          <div className="flex flex-col gap-6 w-full">
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold">🏆 Active Auctions</h2>
                <button 
                  className="btn btn-sm btn-outline"
                  onClick={() => refetchAuctions()}
                >
                  🔄 Refresh
                </button>
              </div>
              <p className="text-sm text-gray-600">
                Place bids on NFT vaults. Each auction lasts 10 minutes. Real-time updates every 5 seconds.
              </p>
            </div>

            <div className="grid gap-4">
              {activeAuctions && activeAuctions.length > 0 ? (
                activeAuctions.map((auction: any, index: number) => (
                  <AuctionCard
                    key={auction.auctionId?.toString() || index}
                    auctionId={Number(auction.auctionId)}
                    vaultAddress={auction.vaultAddress}
                    onVaultDetailsClick={openVaultDetails}
                    onRefreshAll={refetchAuctions}
                  />
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <div className="text-xl mb-2">📭</div>
                  <div>No active auctions at the moment</div>
                  <div className="text-sm">Create a vault and start an auction to see it here!</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Vault Details Modal */}
      {showVaultDetails && (
        <VaultDetails
          vaultAddress={selectedVaultAddress}
          onClose={() => setShowVaultDetails(false)}
        />
      )}
    </>
  );
};