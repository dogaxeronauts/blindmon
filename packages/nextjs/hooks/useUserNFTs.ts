import { useState, useEffect, useCallback } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { 
  UserNFT, 
  fetchNFTMetadata, 
  getNFTTokenURI, 
  getCollectionInfo, 
  getUserNFTTokenIds,
  generateNFTFallbackImage 
} from "~~/utils/nftUtils";

interface UseUserNFTsReturn {
  nfts: UserNFT[];
  loading: boolean;
  error: string | null;
  refreshNFTs: () => void;
  addKnownContract: (contractAddress: string) => void;
}

// Known NFT contracts (can be expanded) - explicitly typed as string array
const KNOWN_NFT_CONTRACTS: readonly string[] = [
  // TestNFT contract deployed on Monad testnet
  "0x1060E2146f434FbeB6a444e38805616B6Abecc6a"
] as const;

export function useUserNFTs(): UseUserNFTsReturn {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  
  const [nfts, setNfts] = useState<UserNFT[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [knownContracts, setKnownContracts] = useState<string[]>([...KNOWN_NFT_CONTRACTS]);

  const addKnownContract = useCallback((contractAddress: string) => {
    if (!knownContracts.includes(contractAddress.toLowerCase())) {
      setKnownContracts(prev => [...prev, contractAddress.toLowerCase()]);
    }
  }, [knownContracts]);

  // Auto-refresh NFTs when wallet connects or known contracts change
  useEffect(() => {
    if (address && publicClient) {
      fetchAllUserNFTs();
      
      // Set up auto-refresh every 30 seconds
      const interval = setInterval(() => {
        fetchAllUserNFTs();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [address, publicClient, knownContracts]);

  const fetchNFTsForContract = useCallback(async (
    contractAddress: string,
    userAddress: string
  ): Promise<UserNFT[]> => {
    if (!publicClient) return [];

    try {
      // Get collection info
      const collectionInfo = await getCollectionInfo(publicClient, contractAddress);
      
      // Get user's token IDs for this contract
      const tokenIds = await getUserNFTTokenIds(publicClient, contractAddress, userAddress);
      
      if (tokenIds.length === 0) {
        return [];
      }

      // Create NFT objects with loading state
      const nftPromises = tokenIds.map(async (tokenId): Promise<UserNFT> => {
        const nft: UserNFT = {
          contractAddress,
          tokenId,
          collectionName: collectionInfo.name,
          isLoading: true,
        };

        try {
          // Get token URI
          const tokenURI = await getNFTTokenURI(publicClient, contractAddress, tokenId);
          
          if (tokenURI) {
            // Fetch metadata
            const metadata = await fetchNFTMetadata(tokenURI);
            
            if (metadata) {
              nft.metadata = metadata;
              nft.name = metadata.name || `${collectionInfo.name || 'NFT'} #${tokenId}`;
              nft.imageUrl = metadata.image;
            }
          }

          // If no image found, use fallback
          if (!nft.imageUrl) {
            nft.imageUrl = generateNFTFallbackImage(contractAddress, tokenId, collectionInfo.name);
          }

          nft.isLoading = false;
          return nft;
        } catch (error) {
          console.error(`Error fetching NFT ${contractAddress}:${tokenId}:`, error);
          
          // Return NFT with fallback data
          nft.name = `${collectionInfo.name || 'NFT'} #${tokenId}`;
          nft.imageUrl = generateNFTFallbackImage(contractAddress, tokenId, collectionInfo.name);
          nft.isLoading = false;
          return nft;
        }
      });

      return Promise.all(nftPromises);
    } catch (error) {
      console.error(`Error fetching NFTs for contract ${contractAddress}:`, error);
      return [];
    }
  }, [publicClient]);

  const fetchAllUserNFTs = useCallback(async () => {
    if (!address || !publicClient) {
      setNfts([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Fetch NFTs from all known contracts
      const allNFTPromises = knownContracts.map(contractAddress => 
        fetchNFTsForContract(contractAddress, address)
      );

      const allNFTResults = await Promise.all(allNFTPromises);
      const allNFTs = allNFTResults.flat();

      setNfts(allNFTs);
    } catch (err) {
      console.error("Error fetching user NFTs:", err);
      setError("Failed to fetch NFTs");
    } finally {
      setLoading(false);
    }
  }, [address, publicClient, knownContracts, fetchNFTsForContract]);

  const refreshNFTs = useCallback(() => {
    if (address && publicClient && knownContracts.length > 0) {
      fetchAllUserNFTs();
    }
  }, [address, publicClient, knownContracts, fetchAllUserNFTs]);

  // Fetch NFTs initially when dependencies change
  useEffect(() => {
    refreshNFTs();
  }, [address, publicClient, knownContracts.length]);

  return {
    nfts,
    loading,
    error,
    refreshNFTs,
    addKnownContract,
  };
}

// Hook for getting NFTs from a specific contract
export function useContractNFTs(contractAddress: string): UseUserNFTsReturn {
  const { address } = useAccount();
  const publicClient = usePublicClient();
  
  const [nfts, setNfts] = useState<UserNFT[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContractNFTs = useCallback(async () => {
    if (!address || !publicClient || !contractAddress) {
      setNfts([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get collection info
      const collectionInfo = await getCollectionInfo(publicClient, contractAddress);
      
      // Get user's token IDs for this contract
      const tokenIds = await getUserNFTTokenIds(publicClient, contractAddress, address);
      
      if (tokenIds.length === 0) {
        setNfts([]);
        return;
      }

      // Create NFT objects with loading state first
      const initialNFTs: UserNFT[] = tokenIds.map(tokenId => ({
        contractAddress,
        tokenId,
        collectionName: collectionInfo.name,
        name: `${collectionInfo.name || 'NFT'} #${tokenId}`,
        imageUrl: generateNFTFallbackImage(contractAddress, tokenId, collectionInfo.name),
        isLoading: true,
      }));

      setNfts(initialNFTs);

      // Then fetch metadata for each NFT
      const nftPromises = tokenIds.map(async (tokenId, index): Promise<void> => {
        try {
          // Get token URI
          const tokenURI = await getNFTTokenURI(publicClient, contractAddress, tokenId);
          
          if (tokenURI) {
            // Fetch metadata
            const metadata = await fetchNFTMetadata(tokenURI);
            
            if (metadata) {
              setNfts(prev => prev.map((nft, i) => 
                i === index ? {
                  ...nft,
                  metadata,
                  name: metadata.name || nft.name,
                  imageUrl: metadata.image || nft.imageUrl,
                  isLoading: false,
                } : nft
              ));
              return;
            }
          }

          // If no metadata found, just update loading state
          setNfts(prev => prev.map((nft, i) => 
            i === index ? { ...nft, isLoading: false } : nft
          ));
        } catch (error) {
          console.error(`Error fetching NFT ${contractAddress}:${tokenId}:`, error);
          
          // Update with error state
          setNfts(prev => prev.map((nft, i) => 
            i === index ? { ...nft, isLoading: false } : nft
          ));
        }
      });

      await Promise.all(nftPromises);
    } catch (err) {
      console.error("Error fetching contract NFTs:", err);
      setError("Failed to fetch NFTs from contract");
    } finally {
      setLoading(false);
    }
  }, [address, publicClient, contractAddress]);

  const refreshNFTs = useCallback(() => {
    fetchContractNFTs();
  }, [fetchContractNFTs]);

  useEffect(() => {
    fetchContractNFTs();
  }, [fetchContractNFTs]);

  return {
    nfts,
    loading,
    error,
    refreshNFTs,
    addKnownContract: () => {}, // Not applicable for single contract hook
  };
}