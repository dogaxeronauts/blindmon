"use client";

import { useState, useEffect } from "react";
import { useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { Address } from "~~/components/scaffold-eth";
import { useNFTVault } from "~~/hooks/useNFTVault";

interface VaultDetailsProps {
  vaultAddress: string;
  isOpen?: boolean;
  onClose?: () => void;
}

export const VaultDetails: React.FC<VaultDetailsProps> = ({ vaultAddress, isOpen = false, onClose }) => {
  const [vaultInfo, setVaultInfo] = useState<any>(null);
  const [nftItems, setNftItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const vaultHook = useNFTVault(vaultAddress);

  useEffect(() => {
    if (isOpen && vaultAddress && vaultHook) {
      fetchVaultData();
    }
  }, [isOpen, vaultAddress, vaultHook]);

  const fetchVaultData = async () => {
    setLoading(true);
    try {
      const [info, items] = await Promise.all([
        vaultHook.getVaultInfo(),
        vaultHook.getNFTItems()
      ]);
      setVaultInfo(info);
      setNftItems([...items || []]);
    } catch (error) {
      console.error("Error fetching vault data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-base-100 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">🎁 Vault Details</h2>
          <button 
            className="btn btn-sm btn-circle btn-ghost"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Vault Info */}
            <div className="bg-base-200 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Vault Information</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Address:</span>
                  <div><Address address={vaultAddress} size="sm" /></div>
                </div>
                {vaultInfo && (
                  <>
                    <div>
                      <span className="text-gray-600">Status:</span>
                      <div className={`badge ${vaultInfo.active ? 'badge-success' : 'badge-error'}`}>
                        {vaultInfo.active ? 'Active' : 'Inactive'}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-600">Creator:</span>
                      <div><Address address={vaultInfo.creator} size="sm" /></div>
                    </div>
                    <div>
                      <span className="text-gray-600">Opened:</span>
                      <div className={`badge ${vaultInfo.opened ? 'badge-warning' : 'badge-info'}`}>
                        {vaultInfo.opened ? 'Yes' : 'No'}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

          {/* NFT Contents */}
          <div className="bg-base-200 p-4 rounded-lg">
            <h3 className="font-semibold mb-3">🎨 NFT Contents & Probabilities</h3>
            
            {nftItems && nftItems.length > 0 ? (
              <div className="space-y-3">
                {/* Probability Visualization */}
                <div className="bg-base-100 p-3 rounded">
                  <h4 className="text-sm font-medium mb-2">Drop Chances:</h4>
                  <div className="flex h-4 rounded-full overflow-hidden bg-base-300">
                    {nftItems.map((nft: any, index: number) => {
                      const totalWeight = nftItems.reduce((sum: number, item: any) => sum + Number(item.weight), 0);
                      const percentage = (Number(nft.weight) / totalWeight) * 100;
                      
                      return (
                        <div
                          key={index}
                          className={`bg-gradient-to-r ${getColorByRarity(percentage)} transition-all hover:brightness-110`}
                          style={{ width: `${percentage}%` }}
                          title={`${percentage.toFixed(1)}% chance`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* NFT List */}
                <div className="space-y-2">
                  {nftItems.map((nft: any, index: number) => {
                    const totalWeight = nftItems.reduce((sum: number, item: any) => sum + Number(item.weight), 0);
                    const percentage = (Number(nft.weight) / totalWeight) * 100;
                    
                    return (
                      <div key={index} className="flex items-center justify-between bg-base-100 p-3 rounded">
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${getColorByRarity(percentage)}`} />
                          <div>
                            <div className="font-medium">NFT #{nft.tokenId?.toString()}</div>
                            <div className="text-xs text-gray-600">
                              <Address address={nft.contractAddress} size="sm" />
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`badge ${getRarityBadge(percentage)}`}>
                            {percentage.toFixed(1)}%
                          </div>
                          <div className="text-xs text-gray-600 mt-1">
                            {getRarityLabel(percentage)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Stats */}
                <div className="bg-info/10 p-3 rounded text-center">
                  <div className="text-sm">
                    📊 Total NFTs: <span className="font-bold">{nftItems.length}</span> | 
                    🎯 Combined Weight: <span className="font-bold">
                      {nftItems.reduce((sum: number, item: any) => sum + Number(item.weight), 0)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                This vault is empty. No NFTs have been added yet.
              </div>
            )}
          </div>

            <div className="flex justify-end">
              <button className="btn btn-primary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Helper functions for rarity styling
function getColorByRarity(percentage: number): string {
  if (percentage >= 50) return "from-gray-400 to-gray-600"; // Common
  if (percentage >= 20) return "from-green-400 to-green-600"; // Uncommon  
  if (percentage >= 10) return "from-blue-400 to-blue-600"; // Rare
  if (percentage >= 5) return "from-purple-400 to-purple-600"; // Epic
  if (percentage >= 1) return "from-orange-400 to-orange-600"; // Legendary
  return "from-red-400 to-red-600"; // Mythic
}

function getRarityBadge(percentage: number): string {
  if (percentage >= 50) return "badge-ghost";
  if (percentage >= 20) return "badge-success";
  if (percentage >= 10) return "badge-info";
  if (percentage >= 5) return "badge-secondary";
  if (percentage >= 1) return "badge-warning";
  return "badge-error";
}

function getRarityLabel(percentage: number): string {
  if (percentage >= 50) return "Common";
  if (percentage >= 20) return "Uncommon";
  if (percentage >= 10) return "Rare";
  if (percentage >= 5) return "Epic";
  if (percentage >= 1) return "Legendary";
  return "Mythic";
}