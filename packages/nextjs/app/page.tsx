"use client";

import type { NextPage } from "next";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";
import { CreateVault } from "~~/components/CreateVault";
import { NFTManager } from "~~/components/NFTManager";
import { AuctionList } from "~~/components/AuctionListImproved";
import { VaultOpener } from "~~/components/VaultOpener";

const Home: NextPage = () => {
  const { address: connectedAddress } = useAccount();

  return (
    <>
      <div className="flex items-center flex-col grow pt-10">
        <div className="px-5 w-full max-w-6xl">
          <h1 className="text-center mb-8">
            <span className="block text-2xl mb-2">Welcome to</span>
            <span className="block text-4xl font-bold">🎁 BlindMon NFT Vaults</span>
          </h1>
          
          <div className="flex justify-center items-center space-x-2 flex-col mb-8">
            <p className="my-2 font-medium">Connected Address:</p>
            <Address address={connectedAddress} />
          </div>

          <div className="text-center mb-8">
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Create NFT mystery vaults, auction them to the highest bidder, and experience the thrill of opening surprise loot boxes! 
              Just like CS:GO cases, but on the blockchain.
            </p>
          </div>

          {connectedAddress ? (
            <div className="space-y-6">
              {/* Vault Creation */}
              <CreateVault />
              
              {/* NFT Management */}
              <NFTManager />
              
              {/* Active Auctions */}
              <AuctionList />
              
              {/* Vault Opening */}
              <VaultOpener />
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-lg">Please connect your wallet to start using BlindMon NFT Vaults</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Home;
