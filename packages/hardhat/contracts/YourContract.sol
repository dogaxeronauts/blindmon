// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./NFTVault.sol";
import "./VaultAuction.sol";
import "./VRFLottery.sol";

/**
 * @title NFTVaultFactory
 * @dev Kullanıcıların kendi NFT kasalarını oluşturmalarını sağlar.
 * Her kasa bağımsız bir kontrat olarak deploy edilir ve auction + lottery sistemi ile çalışır.
 */
contract NFTVaultFactory is Ownable {
    // Vault bilgisi
    struct VaultInfo {
        uint256 id;
        address vaultAddress;
        address creator;
        bool active;
        uint256 auctionId; // Bu vault için auction ID
    }

    // vaultId => VaultInfo
    mapping(uint256 => VaultInfo) public vaults;
    // creator => vaultId[]
    mapping(address => uint256[]) public userVaults;

    uint256 public vaultCount;
    
    // Contract addresses
    address public auctionContract;
    address public lotteryContract;

    event VaultCreated(
        uint256 indexed vaultId,
        address indexed vaultAddress,
        address indexed creator
    );

    event VaultDeactivated(uint256 indexed vaultId, address indexed creator);

    constructor(address _auctionContract, address _lotteryContract) Ownable(msg.sender) {
        require(_auctionContract != address(0), "Invalid auction contract");
        require(_lotteryContract != address(0), "Invalid lottery contract");
        auctionContract = _auctionContract;
        lotteryContract = _lotteryContract;
    }

    /**
     * @dev Yeni kasa oluşturur. Her kullanıcı istediği kadar kasa oluşturabilir.
     */
    function createVault() external returns (address newVault) {
        vaultCount++;

        // Yeni NFTVault kontratını deploy et
        NFTVault vault = new NFTVault();
        vault.initialize(vaultCount, msg.sender, auctionContract, lotteryContract);

        // Bilgileri kaydet
        vaults[vaultCount] = VaultInfo({
            id: vaultCount,
            vaultAddress: address(vault),
            creator: msg.sender,
            active: true,
            auctionId: 0 // Auction henüz başlatılmadı
        });

        userVaults[msg.sender].push(vaultCount);

        emit VaultCreated(vaultCount, address(vault), msg.sender);
        return address(vault);
    }

    /**
     * @dev Vault için auction başlat
     */
    function startAuction(uint256 _vaultId, uint256 _startingPrice) external returns (uint256 auctionId) {
        VaultInfo storage vault = vaults[_vaultId];
        require(vault.creator == msg.sender, "Not vault creator");
        require(vault.active, "Vault not active");
        require(vault.auctionId == 0, "Auction already started");

        // Vault'ta NFT olduğunu kontrol et
        NFTVault vaultContract = NFTVault(vault.vaultAddress);
        require(vaultContract.getNFTCount() > 0, "No NFTs in vault");

        // Auction başlat
        VaultAuction auction = VaultAuction(auctionContract);
        auctionId = auction.createAuction(vault.vaultAddress, _startingPrice);
        
        vault.auctionId = auctionId;
        
        return auctionId;
    }

    /**
     * @dev Bir kullanıcının sahip olduğu tüm kasaları döner.
     */
    function getVaultsByUser(address user) external view returns (VaultInfo[] memory) {
        uint256[] memory ids = userVaults[user];
        VaultInfo[] memory result = new VaultInfo[](ids.length);

        for (uint256 i = 0; i < ids.length; i++) {
            result[i] = vaults[ids[i]];
        }

        return result;
    }

    /**
     * @dev Auction ve Lottery kontrat adreslerini günceller (sadece owner).
     */
    function updateContracts(address _auctionContract, address _lotteryContract) external onlyOwner {
        require(_auctionContract != address(0), "Invalid auction address");
        require(_lotteryContract != address(0), "Invalid lottery address");
        auctionContract = _auctionContract;
        lotteryContract = _lotteryContract;
    }

    /**
     * @dev Kasa’yı devre dışı bırakır (örneğin dolandırıcılık tespiti, acil durum vs.)
     */
    function deactivateVault(uint256 _vaultId) external onlyOwner {
        VaultInfo storage v = vaults[_vaultId];
        require(v.active, "Vault already inactive");
        v.active = false;
        emit VaultDeactivated(_vaultId, v.creator);
    }

    /**
     * @dev Aktif kasa sayısını döner.
     */
    function getActiveVaultCount() external view returns (uint256 count) {
        for (uint256 i = 1; i <= vaultCount; i++) {
            if (vaults[i].active) count++;
        }
    }
}
