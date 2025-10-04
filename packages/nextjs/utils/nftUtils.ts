import { PublicClient } from "viem";

export interface NFTMetadata {
  name?: string;
  description?: string;
  image?: string;
  external_url?: string;
  attributes?: Array<{
    trait_type: string;
    value: string | number;
  }>;
}

export interface UserNFT {
  contractAddress: string;
  tokenId: string;
  metadata?: NFTMetadata;
  imageUrl?: string;
  name?: string;
  collectionName?: string;
  isLoading?: boolean;
}

// ERC721 ABI for token metadata
export const ERC721_ABI = [
  {
    inputs: [{ name: "tokenId", type: "uint256" }],
    name: "tokenURI",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "owner", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ name: "owner", type: "address" }, { name: "index", type: "uint256" }],
    name: "tokenOfOwnerByIndex",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "name",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

/**
 * Fetch NFT metadata from tokenURI
 */
export async function fetchNFTMetadata(tokenURI: string): Promise<NFTMetadata | null> {
  try {
    // Handle IPFS URLs
    let url = tokenURI;
    if (url.startsWith("ipfs://")) {
      url = url.replace("ipfs://", "https://ipfs.io/ipfs/");
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const metadata: NFTMetadata = await response.json();
    
    // Process image URL
    if (metadata.image) {
      if (metadata.image.startsWith("ipfs://")) {
        metadata.image = metadata.image.replace("ipfs://", "https://ipfs.io/ipfs/");
      }
    }

    return metadata;
  } catch (error) {
    console.error("Error fetching NFT metadata:", error);
    return null;
  }
}

/**
 * Get NFT token URI from contract
 */
export async function getNFTTokenURI(
  publicClient: PublicClient,
  contractAddress: string,
  tokenId: string
): Promise<string | null> {
  try {
    const tokenURI = await publicClient.readContract({
      address: contractAddress as `0x${string}`,
      abi: ERC721_ABI,
      functionName: "tokenURI",
      args: [BigInt(tokenId)],
    });

    return tokenURI as string;
  } catch (error) {
    console.error("Error getting token URI:", error);
    return null;
  }
}

/**
 * Get collection name from contract
 */
export async function getCollectionInfo(
  publicClient: PublicClient,
  contractAddress: string
): Promise<{ name?: string; symbol?: string }> {
  try {
    const [name, symbol] = await Promise.allSettled([
      publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: ERC721_ABI,
        functionName: "name",
      }),
      publicClient.readContract({
        address: contractAddress as `0x${string}`,
        abi: ERC721_ABI,
        functionName: "symbol",
      }),
    ]);

    return {
      name: name.status === "fulfilled" ? (name.value as string) : undefined,
      symbol: symbol.status === "fulfilled" ? (symbol.value as string) : undefined,
    };
  } catch (error) {
    console.error("Error getting collection info:", error);
    return {};
  }
}

/**
 * Get user's NFT balance for a specific contract
 */
export async function getNFTBalance(
  publicClient: PublicClient,
  contractAddress: string,
  userAddress: string
): Promise<number> {
  try {
    const balance = await publicClient.readContract({
      address: contractAddress as `0x${string}`,
      abi: ERC721_ABI,
      functionName: "balanceOf",
      args: [userAddress as `0x${string}`],
    });

    return Number(balance);
  } catch (error) {
    console.error("Error getting NFT balance:", error);
    return 0;
  }
}

/**
 * Get user's NFT token IDs for a specific contract
 */
export async function getUserNFTTokenIds(
  publicClient: PublicClient,
  contractAddress: string,
  userAddress: string
): Promise<string[]> {
  try {
    const balance = await getNFTBalance(publicClient, contractAddress, userAddress);
    
    if (balance === 0) {
      return [];
    }

    const tokenIds: string[] = [];
    const promises = [];

    for (let i = 0; i < balance; i++) {
      promises.push(
        publicClient.readContract({
          address: contractAddress as `0x${string}`,
          abi: ERC721_ABI,
          functionName: "tokenOfOwnerByIndex",
          args: [userAddress as `0x${string}`, BigInt(i)],
        })
      );
    }

    const results = await Promise.allSettled(promises);
    
    results.forEach((result) => {
      if (result.status === "fulfilled") {
        tokenIds.push((result.value as bigint).toString());
      }
    });

    return tokenIds;
  } catch (error) {
    console.error("Error getting user NFT token IDs:", error);
    return [];
  }
}

/**
 * Create a fallback image for NFTs without proper metadata
 */
export function generateNFTFallbackImage(
  contractAddress: string,
  tokenId: string,
  collectionName?: string
): string {
  // Create a simple SVG placeholder
  const svg = `
    <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
      <rect width="300" height="300" fill="#f3f4f6"/>
      <text x="150" y="140" font-family="Arial, sans-serif" font-size="14" fill="#6b7280" text-anchor="middle">
        ${collectionName || 'NFT'}
      </text>
      <text x="150" y="160" font-family="Arial, sans-serif" font-size="12" fill="#9ca3af" text-anchor="middle">
        #${tokenId}
      </text>
      <text x="150" y="180" font-family="Arial, sans-serif" font-size="10" fill="#d1d5db" text-anchor="middle">
        ${contractAddress.slice(0, 6)}...${contractAddress.slice(-4)}
      </text>
    </svg>
  `;
  
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

/**
 * Validate if an image URL is accessible
 */
export async function validateImageUrl(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    const contentType = response.headers.get('content-type');
    return response.ok && !!contentType?.startsWith('image/');
  } catch {
    return false;
  }
}