import { useScaffoldContract } from "~~/hooks/scaffold-eth";
import { useWalletClient, usePublicClient } from "wagmi";
import { getContract } from "viem";

// NFTVault contract ABI - sadece ihtiyacımız olan fonksiyonlar
const NFTVaultABI = [
  {
    "inputs": [
      {"internalType": "address", "name": "_nftContract", "type": "address"},
      {"internalType": "uint256", "name": "_tokenId", "type": "uint256"},
      {"internalType": "uint256", "name": "_weight", "type": "uint256"}
    ],
    "name": "addNFT",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getVaultInfo",
    "outputs": [
      {
        "components": [
          {"internalType": "uint256", "name": "vaultId", "type": "uint256"},
          {"internalType": "address", "name": "creator", "type": "address"},
          {"internalType": "bool", "name": "opened", "type": "bool"},
          {"internalType": "bool", "name": "active", "type": "bool"},
          {"internalType": "uint256", "name": "totalWeight", "type": "uint256"},
          {"internalType": "uint256", "name": "createdAt", "type": "uint256"}
        ],
        "internalType": "struct NFTVault.VaultInfo",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getNFTItems",
    "outputs": [
      {
        "components": [
          {"internalType": "address", "name": "contractAddress", "type": "address"},
          {"internalType": "uint256", "name": "tokenId", "type": "uint256"},
          {"internalType": "uint256", "name": "weight", "type": "uint256"},
          {"internalType": "bool", "name": "claimed", "type": "bool"}
        ],
        "internalType": "struct NFTVault.NFTItem[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "openVault",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "claimNFT",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export const useNFTVault = (vaultAddress: string) => {
  const { data: walletClient } = useWalletClient();
  const publicClient = usePublicClient();

  const getWriteContract = () => {
    if (!walletClient || !vaultAddress) return null;
    
    return getContract({
      address: vaultAddress as `0x${string}`,
      abi: NFTVaultABI,
      client: walletClient,
    });
  };

  const getReadContract = () => {
    if (!publicClient || !vaultAddress) return null;
    
    return getContract({
      address: vaultAddress as `0x${string}`,
      abi: NFTVaultABI,
      client: publicClient,
    });
  };

  const addNFT = async (nftContract: string, tokenId: string, weight: number) => {
    const contract = getWriteContract();
    if (!contract) throw new Error("Contract not available");
    
    return await contract.write.addNFT([
      nftContract as `0x${string}`,
      BigInt(tokenId),
      BigInt(weight)
    ]);
  };

  const openVault = async () => {
    const contract = getWriteContract();
    if (!contract) throw new Error("Contract not available");
    
    return await contract.write.openVault();
  };

  const claimNFT = async () => {
    const contract = getWriteContract();
    if (!contract) throw new Error("Contract not available");
    
    return await contract.write.claimNFT();
  };

  const getVaultInfo = async () => {
    const contract = getReadContract();
    if (!contract) return null;
    
    return await contract.read.getVaultInfo();
  };

  const getNFTItems = async () => {
    const contract = getReadContract();
    if (!contract) return null;
    
    return await contract.read.getNFTItems();
  };

  return {
    addNFT,
    openVault,
    claimNFT,
    getVaultInfo,
    getNFTItems,
  };
};