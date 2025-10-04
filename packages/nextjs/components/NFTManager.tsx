"use client";

import { useState, useEffect } from "react";
import { useScaffoldWriteContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { useNFTVault } from "~~/hooks/useNFTVault";
import { useUserNFTs, useContractNFTs } from "~~/hooks/useUserNFTs";
import { NFTImage } from "~~/components/NFTImage";
import { NFTCard } from "~~/components/NFTCard";
import { UserNFT } from "~~/utils/nftUtils";

interface NFTToAdd {
  id: string;
  contractAddress: string;
  tokenId: string;
  probability: number;
  name: string;
  imageUrl?: string;
}

export const NFTManager = () => {
  const { address } = useAccount();
  const [selectedVault, setSelectedVault] = useState("");
  const [nftContract, setNftContract] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [probability, setProbability] = useState<number>(10);
  const [nftName, setNftName] = useState("");
  const [startingPrice, setStartingPrice] = useState("");
  const [nftsToAdd, setNftsToAdd] = useState<NFTToAdd[]>([]);
  const [isAddingNFTs, setIsAddingNFTs] = useState(false);
  const [selectedContract, setSelectedContract] = useState("");
  const [viewMode, setViewMode] = useState<"manual" | "wallet">("wallet");

  // Use the vault hook for selected vault
  const vaultHook = useNFTVault(selectedVault);

  // Get user's NFTs
  const { nfts: userNFTs, loading: nftsLoading, error: nftsError, addKnownContract } = useUserNFTs();
  
  // Get NFTs from a specific contract
  const { nfts: contractNFTs, loading: contractLoading } = useContractNFTs(selectedContract);

  const { data: userVaults } = useScaffoldReadContract({
    contractName: "NFTVaultFactory",
    functionName: "getVaultsByUser",
    args: [address],
  });

  const { data: testNFTBalance } = useScaffoldReadContract({
    contractName: "TestNFT",
    functionName: "balanceOf",
    args: [address],
  });

  const { writeContractAsync: mintTestNFT } = useScaffoldWriteContract("TestNFT");

  const { writeContractAsync: approveNFT } = useScaffoldWriteContract("TestNFT");

  const { writeContractAsync: startAuction } = useScaffoldWriteContract("NFTVaultFactory");

  const { data: deployedContracts } = useScaffoldReadContract({
    contractName: "TestNFT",
    functionName: "totalSupply", // Just to get contract info
  });

  // Auto-fill TestNFT contract address and add to known contracts
  useEffect(() => {
    const testNFTAddress = "0x1060E2146f434FbeB6a444e38805616B6Abecc6a";
    if (!nftContract) {
      setNftContract(testNFTAddress); 
    }
    // Add TestNFT to known contracts for scanning
    addKnownContract(testNFTAddress);
  }, [nftContract, addKnownContract]);

  const handleMintTestNFT = async () => {
    if (!address) return;
    
    try {
      await mintTestNFT({
        functionName: "publicMint",
      });
      console.log("Test NFT minted successfully!");
    } catch (error) {
      console.error("Error minting NFT:", error);
    }
  };

  const addNFTToList = (nft?: UserNFT) => {
    let newNFT: NFTToAdd;
    
    if (nft) {
      // Adding from wallet view
      newNFT = {
        id: `${nft.contractAddress}-${nft.tokenId}`,
        contractAddress: nft.contractAddress,
        tokenId: nft.tokenId,
        probability,
        name: nft.name || `NFT #${nft.tokenId}`,
        imageUrl: nft.imageUrl
      };
    } else {
      // Adding manually
      if (!nftContract || !tokenId || !nftName || probability <= 0) return;
      
      newNFT = {
        id: `${nftContract}-${tokenId}`,
        contractAddress: nftContract,
        tokenId,
        probability,
        name: nftName
      };
    }
    
    // Check if NFT is already added
    if (nftsToAdd.find(existing => existing.id === newNFT.id)) {
      alert("This NFT is already added to the vault!");
      return;
    }
    
    setNftsToAdd([...nftsToAdd, newNFT]);
    
    // Reset manual form
    if (!nft) {
      setTokenId("");
      setNftName("");
      setProbability(10);
    }
  };

  const removeNFTFromList = (id: string) => {
    setNftsToAdd(nftsToAdd.filter(nft => nft.id !== id));
  };

  const getTotalProbability = () => {
    return nftsToAdd.reduce((total, nft) => total + nft.probability, 0);
  };

  const handleAddAllNFTsToVault = async () => {
    if (!selectedVault || nftsToAdd.length === 0) return;
    
    setIsAddingNFTs(true);
    try {
      // First approve all NFTs
      for (const nft of nftsToAdd) {
        await approveNFT({
          functionName: "approve",
          args: [selectedVault, BigInt(nft.tokenId)],
        });
        console.log(`NFT ${nft.tokenId} approved`);
        
        // Then add NFT to vault with its probability
        await vaultHook.addNFT(nft.contractAddress, nft.tokenId, nft.probability);
        console.log(`NFT ${nft.tokenId} added to vault with ${nft.probability}% probability`);
      }
      
      // Clear the list after successful addition
      setNftsToAdd([]);
      console.log("All NFTs successfully added to vault!");
    } catch (error) {
      console.error("Error adding NFTs to vault:", error);
    } finally {
      setIsAddingNFTs(false);
    }
  };

  const handleStartAuction = async () => {
    if (!selectedVault || !startingPrice) return;
    
    try {
      const vaultInfo = userVaults?.find((v: any) => v.vaultAddress === selectedVault);
      if (!vaultInfo) return;
      
      await startAuction({
        functionName: "startAuction",
        args: [vaultInfo.id, parseEther(startingPrice)],
      });
      console.log("Auction started successfully!");
    } catch (error) {
      console.error("Error starting auction:", error);
    }
  };

  return (
    <div className="bg-base-100 border-base-300 border shadow-md shadow-secondary rounded-3xl px-6 lg:px-8 mb-6 space-y-1 py-4">
      <div className="flex">
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold">🎨 NFT Management</h2>
            <p className="text-sm text-gray-600">
              Manage your NFTs and vault auctions - Select NFTs from your wallet or add manually
            </p>
          </div>

          {/* Test NFT Section */}
          <div className="border rounded-lg p-4 bg-base-200">
            <h3 className="text-lg font-semibold mb-3">🏗️ Test NFT Collection</h3>
            <div className="flex items-center gap-4 mb-3">
              <span>Your Balance: <span className="font-bold text-primary">{testNFTBalance?.toString() || "0"}</span> NFTs</span>
              <button className="btn btn-sm btn-primary" onClick={handleMintTestNFT}>
                🎭 Mint Test NFT
              </button>
            </div>
          </div>

          {/* Vault Selection */}
          {userVaults && userVaults.length > 0 && (
            <div className="border rounded-lg p-4 bg-base-200">
              <h3 className="text-lg font-semibold mb-3">🎁 Select Vault</h3>
              <select
                className="select select-bordered w-full"
                value={selectedVault}
                onChange={(e) => setSelectedVault(e.target.value)}
              >
                <option value="">Choose a vault...</option>
                {userVaults.map((vault: any, index: number) => (
                  <option key={index} value={vault.vaultAddress}>
                    Vault #{vault.id?.toString()} - {vault.vaultAddress}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Add NFT to Vault */}
          {selectedVault && (
            <div className="border rounded-lg p-4 bg-base-200">
              <h3 className="text-lg font-semibold mb-4">📦 Add NFTs to Vault</h3>
              
              {/* View Mode Toggle */}
              <div className="flex gap-2 mb-6">
                <button
                  className={`btn btn-sm ${viewMode === "wallet" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setViewMode("wallet")}
                >
                  👛 From Wallet
                </button>
                <button
                  className={`btn btn-sm ${viewMode === "manual" ? "btn-primary" : "btn-outline"}`}
                  onClick={() => setViewMode("manual")}
                >
                  ✍️ Manual Entry
                </button>
              </div>

              {/* Wallet View - MagicEden Style */}
              {viewMode === "wallet" && (
                <div className="space-y-6">
                  {/* Stats Header */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-base-100 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-primary">{userNFTs.length}</div>
                      <div className="text-sm text-gray-600">Total NFTs</div>
                    </div>
                    <div className="bg-base-100 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-secondary">{nftsToAdd.length}</div>
                      <div className="text-sm text-gray-600">Selected</div>
                    </div>
                    <div className="bg-base-100 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-accent">{getTotalProbability()}%</div>
                      <div className="text-sm text-gray-600">Total Chance</div>
                    </div>
                  </div>

                  {/* Contract Filter */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="🔍 Filter by contract address..."
                      className="input input-bordered flex-1"
                      value={selectedContract}
                      onChange={(e) => {
                        setSelectedContract(e.target.value);
                        if (e.target.value) {
                          addKnownContract(e.target.value);
                        }
                      }}
                    />
                    <button 
                      className="btn btn-outline"
                      onClick={() => setSelectedContract("")}
                    >
                      Clear
                    </button>
                  </div>

                  {/* NFTs Grid */}
                  {nftsLoading || contractLoading ? (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <span className="loading loading-spinner loading-sm"></span>
                        <span className="text-sm text-gray-600">Loading your NFTs...</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {[...Array(10)].map((_, i) => (
                          <div key={i} className="bg-base-100 rounded-lg p-3 animate-pulse border">
                            <div className="w-full h-40 bg-base-300 rounded-lg mb-3"></div>
                            <div className="h-4 bg-base-300 rounded mb-2"></div>
                            <div className="h-3 bg-base-300 rounded w-3/4 mb-2"></div>
                            <div className="h-8 bg-base-300 rounded"></div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {nftsError && (
                        <div className="alert alert-warning">
                          <span>⚠️ {nftsError}</span>
                        </div>
                      )}
                      
                      {/* Display NFTs */}
                      {(selectedContract ? contractNFTs : userNFTs).length > 0 ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold">
                              {selectedContract ? `NFTs from ${selectedContract.slice(0,6)}...${selectedContract.slice(-4)}` : "Your NFT Collection"}
                            </h4>
                            <span className="text-sm text-gray-600">
                              {(selectedContract ? contractNFTs : userNFTs).length} items
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                            {(selectedContract ? contractNFTs : userNFTs).map((nft, index) => (
                              <NFTCard
                                key={`${nft.contractAddress}-${nft.tokenId}`}
                                nft={nft}
                                isSelected={!!nftsToAdd.find(existing => existing.id === `${nft.contractAddress}-${nft.tokenId}`)}
                                onSelect={() => addNFTToList(nft)}
                                probability={probability}
                                onProbabilityChange={setProbability}
                              />
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-16 text-gray-500">
                          <div className="text-6xl mb-4">🎨</div>
                          <h3 className="text-xl font-bold mb-2">No NFTs Found</h3>
                          <p className="text-sm mb-6 max-w-md mx-auto">
                            {selectedContract 
                              ? "No NFTs found in this contract. Make sure the contract address is correct and you own NFTs from this collection."
                              : "Your wallet doesn't have any NFTs yet. Start by minting some test NFTs or check your wallet connection."
                            }
                          </p>
                          {!selectedContract && (
                            <div className="space-y-3">
                              <button className="btn btn-primary" onClick={handleMintTestNFT}>
                                🎭 Mint Test NFT
                              </button>
                              <div className="text-xs text-gray-400">
                                Test NFTs are free to mint on Monad testnet
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Manual Entry View */}
              {viewMode === "manual" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <input
                      type="text"
                      placeholder="NFT Contract Address"
                      className="input input-bordered"
                      value={nftContract}
                      onChange={(e) => setNftContract(e.target.value)}
                    />
                    <input
                      type="number"
                      placeholder="Token ID"
                      className="input input-bordered"
                      value={tokenId}
                      onChange={(e) => setTokenId(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="NFT Name (e.g., Rare Sword)"
                      className="input input-bordered"
                      value={nftName}
                      onChange={(e) => setNftName(e.target.value)}
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="50"
                        className="range range-primary flex-1"
                        value={probability}
                        onChange={(e) => setProbability(Number(e.target.value))}
                      />
                      <span className="text-sm font-medium w-12">{probability}%</span>
                    </div>
                  </div>
                  
                  <button
                    className="btn btn-secondary mb-4 w-full"
                    onClick={() => addNFTToList()}
                    disabled={!nftContract || !tokenId || !nftName || probability <= 0}
                  >
                    ➕ Add to List
                  </button>
                </div>
              )}

              {/* NFT List */}
              {nftsToAdd.length > 0 && (
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-semibold">NFTs to Add ({nftsToAdd.length})</h4>
                    <div className="text-sm">
                      Total Probability: <span className={`font-bold ${getTotalProbability() === 100 ? 'text-success' : getTotalProbability() > 100 ? 'text-error' : 'text-warning'}`}>
                        {getTotalProbability()}%
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {nftsToAdd.map((nft) => (
                      <div key={nft.id} className="flex items-center justify-between bg-base-300 p-3 rounded-lg">
                        <div className="flex items-center gap-3">
                          {nft.imageUrl && (
                            <NFTImage
                              src={nft.imageUrl}
                              alt={nft.name}
                              contractAddress={nft.contractAddress}
                              tokenId={nft.tokenId}
                              size="sm"
                              className="w-12 h-12"
                            />
                          )}
                          <div className="flex-1">
                            <div className="font-medium">{nft.name}</div>
                            <div className="text-xs text-gray-600">Token #{nft.tokenId}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="badge badge-primary">{nft.probability}%</span>
                          <button
                            className="btn btn-xs btn-error"
                            onClick={() => removeNFTFromList(nft.id)}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <button
                    className={`btn btn-primary mt-4 w-full ${isAddingNFTs ? "loading" : ""}`}
                    onClick={handleAddAllNFTsToVault}
                    disabled={nftsToAdd.length === 0 || isAddingNFTs}
                  >
                    {isAddingNFTs ? "Adding..." : `🎁 Add All ${nftsToAdd.length} NFTs to Vault`}
                  </button>
                  
                  {getTotalProbability() !== 100 && (
                    <div className="alert alert-warning mt-2">
                      <span>⚠️ Total probability should equal 100% for fair distribution</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Start Auction */}
          {selectedVault && (
            <div className="border rounded-lg p-4 bg-base-200">
              <h3 className="text-lg font-semibold mb-3">🏆 Start Auction</h3>
              <div className="flex gap-4">
                <input
                  type="number"
                  step="0.001"
                  placeholder="Starting Price (ETH)"
                  className="input input-bordered flex-1"
                  value={startingPrice}
                  onChange={(e) => setStartingPrice(e.target.value)}
                />
                <button
                  className="btn btn-secondary"
                  onClick={handleStartAuction}
                  disabled={!startingPrice}
                >
                  🚀 Start Auction
                </button>
              </div>
              <div className="text-sm text-gray-600 mt-2">
                ⏰ Auction will run for 10 minutes once started
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper function to parse ether
function parseEther(value: string): bigint {
  return BigInt(Math.floor(parseFloat(value) * 1e18));
}