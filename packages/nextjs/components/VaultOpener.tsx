"use client";

import { useState, useEffect } from "react";
import { useScaffoldWriteContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useAccount, usePublicClient } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { useNFTVault } from "~~/hooks/useNFTVault";
import { formatEther } from "viem";

export const VaultOpener = () => {
  const { address } = useAccount();
  const [isOpening, setIsOpening] = useState<string>("");
  const [isClaiming, setIsClaiming] = useState<string>("");
  const [wonVaults, setWonVaults] = useState<any[]>([]);

  const publicClient = usePublicClient();

  // Get all auctions to filter won ones
  const { data: allAuctions, refetch: refetchAuctions } = useScaffoldReadContract({
    contractName: "VaultAuction",
    functionName: "getUserAuctions",
    args: [address],
  });

  // Filter won auctions (where user is currentBidder and auction is ended)
  useEffect(() => {
    if (allAuctions && address) {
      const won = allAuctions.filter((auction: any) => 
        auction.currentBidder?.toLowerCase() === address.toLowerCase() && 
        (auction.ended || (Date.now() / 1000 > Number(auction.endTime)))
      );
      setWonVaults(won);
    }
  }, [allAuctions, address]);

  const handleOpenVault = async (vaultAddress: string) => {
    if (!address) return;
    
    setIsOpening(vaultAddress);
    try {
      const vaultActions = useNFTVault(vaultAddress);
      await vaultActions.openVault();
      console.log("Vault opened successfully!");
      // Refresh data
      setTimeout(() => refetchAuctions(), 2000);
    } catch (error) {
      console.error("Error opening vault:", error);
    } finally {
      setIsOpening("");
    }
  };

  const handleClaimNFT = async (vaultAddress: string) => {
    if (!address) return;
    
    setIsClaiming(vaultAddress);
    try {
      const vaultActions = useNFTVault(vaultAddress);
      await vaultActions.claimNFT();
      console.log("NFT claimed successfully!");
      // Refresh data
      setTimeout(() => refetchAuctions(), 2000);
    } catch (error) {
      console.error("Error claiming NFT:", error);
    } finally {
      setIsClaiming("");
    }
  };

  return (
    <div className="bg-base-100 border-base-300 border shadow-md shadow-secondary rounded-3xl px-6 lg:px-8 mb-6 space-y-1 py-4">
      <div className="flex">
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">📦 Open Your Vaults</h2>
              <button 
                className="btn btn-sm btn-outline"
                onClick={() => refetchAuctions()}
              >
                🔄 Refresh
              </button>
            </div>
            <p className="text-sm text-gray-600">
              Open vaults you won in auctions and claim your NFTs! Each vault contains a randomly selected NFT based on probabilities.
            </p>
          </div>

          {wonVaults && wonVaults.length > 0 ? (
            <div className="grid gap-4">
              {wonVaults.map((auction: any, index: number) => (
                <VaultCard
                  key={index}
                  auction={auction}
                  isOpening={isOpening === auction.vaultAddress}
                  isClaiming={isClaiming === auction.vaultAddress}
                  onOpenVault={handleOpenVault}
                  onClaimNFT={handleClaimNFT}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-xl mb-2">🎁</div>
              <div className="font-medium mb-1">No vaults to open yet</div>
              <div className="text-sm">Win auctions to get vaults that you can open!</div>
              <div className="text-xs mt-2">Tip: Check active auctions above to place bids</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface VaultCardProps {
  auction: any;
  isOpening: boolean;
  isClaiming: boolean;
  onOpenVault: (vaultAddress: string) => void;
  onClaimNFT: (vaultAddress: string) => void;
}

const VaultCard = ({ auction, isOpening, isClaiming, onOpenVault, onClaimNFT }: VaultCardProps) => {
  const vaultHook = useNFTVault(auction.vaultAddress);
  const [vaultInfo, setVaultInfo] = useState<any>(null);
  const [vaultItems, setVaultItems] = useState<any[]>([]);

  useEffect(() => {
    const loadVaultData = async () => {
      try {
        const info = await vaultHook.getVaultInfo();
        const items = await vaultHook.getNFTItems();
        setVaultInfo(info);
        setVaultItems(items || []);
      } catch (error) {
        console.error("Error loading vault data:", error);
      }
    };

    if (auction.vaultAddress) {
      loadVaultData();
    }
  }, [auction.vaultAddress, vaultHook]);

  const isVaultOpened = vaultInfo?.opened;
  const hasUnclaimedNFT = vaultItems.some((item: any) => !item.claimed);

  return (
    <div className="border rounded-lg p-4 bg-base-200 hover:bg-base-300 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-semibold text-lg flex items-center gap-2">
            🏆 Won Vault #{auction.auctionId?.toString()}
            {isVaultOpened && <span className="badge badge-success badge-sm">Opened</span>}
          </h3>
          <div className="text-sm text-gray-600 mb-1">Vault Address:</div>
          <Address address={auction.vaultAddress} size="sm" />
        </div>
        
        <div className="text-right">
          <div className="text-sm text-gray-600">Winning Bid</div>
          <div className="font-bold text-lg text-success">
            {formatEther(auction.currentBid)} ETH
          </div>
        </div>
      </div>

      {/* Vault Stats */}
      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
        <div className="bg-base-100 rounded p-2">
          <div className="text-gray-600">Total NFTs</div>
          <div className="font-bold">{vaultItems.length}</div>
        </div>
        <div className="bg-base-100 rounded p-2">
          <div className="text-gray-600">Status</div>
          <div className="font-bold">
            {isVaultOpened ? (
              hasUnclaimedNFT ? "Ready to Claim" : "All Claimed"
            ) : "Unopened"}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        {!isVaultOpened ? (
          <button
            className={`btn btn-primary flex-1 ${isOpening ? "loading" : ""}`}
            onClick={() => onOpenVault(auction.vaultAddress)}
            disabled={isOpening}
          >
            {isOpening ? "Opening..." : "🎲 Open Vault"}
          </button>
        ) : hasUnclaimedNFT ? (
          <button
            className={`btn btn-secondary flex-1 ${isClaiming ? "loading" : ""}`}
            onClick={() => onClaimNFT(auction.vaultAddress)}
            disabled={isClaiming}
          >
            {isClaiming ? "Claiming..." : "🎁 Claim NFT"}
          </button>
        ) : (
          <div className="flex-1 text-center py-2 text-success font-medium">
            ✅ All NFTs Claimed
          </div>
        )}
      </div>

      <div className="text-xs text-gray-500 mt-2">
        {!isVaultOpened 
          ? "Opening vault will randomly select an NFT based on probabilities"
          : "NFT has been randomly selected and is ready for claiming"
        }
      </div>
    </div>
  );
};