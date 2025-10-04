"use client";

import { useState } from "react";
import { useScaffoldWriteContract, useScaffoldReadContract } from "~~/hooks/scaffold-eth";
import { useAccount } from "wagmi";
import { Address } from "~~/components/scaffold-eth";

export const CreateVault = () => {
  const { address } = useAccount();
  const [isCreating, setIsCreating] = useState(false);

  const { writeContractAsync: createVault } = useScaffoldWriteContract("NFTVaultFactory");

  const { data: userVaults } = useScaffoldReadContract({
    contractName: "NFTVaultFactory",
    functionName: "getVaultsByUser",
    args: [address],
  });

  const handleCreateVault = async () => {
    if (!address) return;
    
    setIsCreating(true);
    try {
      await createVault({
        functionName: "createVault",
      });
      console.log("Vault created successfully!");
    } catch (error) {
      console.error("Error creating vault:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="bg-base-100 border-base-300 border shadow-md shadow-secondary rounded-3xl px-6 lg:px-8 mb-6 space-y-1 py-4">
      <div className="flex">
        <div className="flex flex-col gap-6 w-full">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold">🎁 Create NFT Vault</h2>
            <p className="text-sm text-gray-600">
              Create a new vault to hold your NFTs for auction
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <button
              className={`btn btn-primary ${isCreating ? "loading" : ""}`}
              onClick={handleCreateVault}
              disabled={!address || isCreating}
            >
              {isCreating ? "Creating..." : "Create New Vault"}
            </button>

            {userVaults && userVaults.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-3">Your Vaults</h3>
                <div className="space-y-2">
                  {userVaults.map((vault: any, index: number) => (
                    <div key={index} className="border rounded-lg p-3 bg-base-200">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Vault #{vault.id?.toString()}</span>
                        <Address address={vault.vaultAddress} size="sm" />
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        Status: {vault.active ? "Active" : "Inactive"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};