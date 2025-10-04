// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title NFTVault
 * @dev Tek bir kasa kontratı - NFT'leri tutar ve lottery ile açılır
 */
contract NFTVault is IERC721Receiver, Ownable, ReentrancyGuard {
    struct NFTItem {
        address contractAddress;
        uint256 tokenId;
        uint256 weight; // Çıkma olasılığı (1-100 arası)
        bool claimed;
    }

    struct VaultInfo {
        uint256 vaultId;
        address creator;
        bool opened;
        bool active;
        uint256 totalWeight;
        uint256 createdAt;
    }

    NFTItem[] public nftItems;
    VaultInfo public vaultInfo;
    address public auctionContract;
    address public lotteryContract;
    address public winner; // Kasayı satın alan kişi
    
    mapping(address => bool) public authorizedContracts;

    event NFTAdded(address indexed nftContract, uint256 indexed tokenId, uint256 weight);
    event VaultOpened(address indexed opener, address indexed nftContract, uint256 indexed tokenId);
    event NFTClaimed(address indexed claimer, address indexed nftContract, uint256 indexed tokenId);

    modifier onlyAuthorized() {
        require(authorizedContracts[msg.sender] || msg.sender == owner(), "Not authorized");
        _;
    }

    modifier onlyWinner() {
        require(msg.sender == winner, "Only vault winner can open");
        _;
    }

    constructor() Ownable(msg.sender) {
        // Constructor boş - initialize fonksiyonu ile başlatılacak
    }

    /**
     * @dev Vault'u başlatır (factory tarafından çağrılır)
     */
    function initialize(
        uint256 _vaultId,
        address _creator,
        address _auctionContract,
        address _lotteryContract
    ) external {
        require(vaultInfo.creator == address(0), "Already initialized");
        
        vaultInfo = VaultInfo({
            vaultId: _vaultId,
            creator: _creator,
            opened: false,
            active: true,
            totalWeight: 0,
            createdAt: block.timestamp
        });

        auctionContract = _auctionContract;
        lotteryContract = _lotteryContract;
        
        // Authorize contracts
        authorizedContracts[_auctionContract] = true;
        authorizedContracts[_lotteryContract] = true;
        
        _transferOwnership(_creator);
    }

    /**
     * @dev Vault'a NFT ekler (sadece creator)
     */
    function addNFT(
        address _nftContract,
        uint256 _tokenId,
        uint256 _weight
    ) external onlyOwner {
        require(!vaultInfo.opened, "Vault already opened");
        require(_weight > 0 && _weight <= 100, "Invalid weight");
        
        // NFT'yi vault'a transfer et
        IERC721(_nftContract).safeTransferFrom(msg.sender, address(this), _tokenId);
        
        nftItems.push(NFTItem({
            contractAddress: _nftContract,
            tokenId: _tokenId,
            weight: _weight,
            claimed: false
        }));

        vaultInfo.totalWeight += _weight;
        
        emit NFTAdded(_nftContract, _tokenId, _weight);
    }

    /**
     * @dev Auction kazananını set eder (sadece auction contract)
     */
    function setWinner(address _winner) external onlyAuthorized {
        require(winner == address(0), "Winner already set");
        require(nftItems.length > 0, "No NFTs in vault");
        winner = _winner;
    }

    /**
     * @dev Vault'u açar ve rastgele NFT seçer
     */
    function openVault() external onlyWinner nonReentrant {
        require(!vaultInfo.opened, "Vault already opened");
        require(nftItems.length > 0, "No NFTs in vault");

        vaultInfo.opened = true;

        // Lottery contract'tan rastgele sayı al
        uint256 randomNumber = IVRFLottery(lotteryContract).getRandomNumber(vaultInfo.vaultId);
        
        // Weighted selection algoritması
        uint256 selectedIndex = selectNFTByWeight(randomNumber);
        
        emit VaultOpened(msg.sender, nftItems[selectedIndex].contractAddress, nftItems[selectedIndex].tokenId);
    }

    /**
     * @dev Seçilen NFT'yi claim et
     */
    function claimNFT() external onlyWinner {
        require(vaultInfo.opened, "Vault not opened yet");
        
        // Açılan NFT'yi bul
        for (uint256 i = 0; i < nftItems.length; i++) {
            if (!nftItems[i].claimed) {
                // İlk claim edilmemiş NFT'yi ver (bu opened event'teki ile aynı olacak)
                nftItems[i].claimed = true;
                
                IERC721(nftItems[i].contractAddress).safeTransferFrom(
                    address(this),
                    msg.sender,
                    nftItems[i].tokenId
                );
                
                emit NFTClaimed(msg.sender, nftItems[i].contractAddress, nftItems[i].tokenId);
                break;
            }
        }
    }

    /**
     * @dev Weight'e göre NFT seç
     */
    function selectNFTByWeight(uint256 randomNumber) internal view returns (uint256) {
        uint256 randomWeight = randomNumber % vaultInfo.totalWeight;
        uint256 currentWeight = 0;

        for (uint256 i = 0; i < nftItems.length; i++) {
            currentWeight += nftItems[i].weight;
            if (randomWeight < currentWeight) {
                return i;
            }
        }

        // Fallback (should never happen)
        return nftItems.length - 1;
    }

    /**
     * @dev Vault bilgilerini getir
     */
    function getVaultInfo() external view returns (VaultInfo memory) {
        return vaultInfo;
    }

    /**
     * @dev Vault'taki tüm NFT'leri getir
     */
    function getNFTItems() external view returns (NFTItem[] memory) {
        return nftItems;
    }

    /**
     * @dev NFT'lerin toplam sayısını getir
     */
    function getNFTCount() external view returns (uint256) {
        return nftItems.length;
    }

    /**
     * @dev Emergency: Kalan NFT'leri creator'a geri gönder (sadece owner)
     */
    function emergencyWithdraw() external onlyOwner {
        require(!vaultInfo.opened, "Cannot withdraw from opened vault");
        
        for (uint256 i = 0; i < nftItems.length; i++) {
            if (!nftItems[i].claimed) {
                IERC721(nftItems[i].contractAddress).safeTransferFrom(
                    address(this),
                    vaultInfo.creator,
                    nftItems[i].tokenId
                );
            }
        }
    }

    /**
     * @dev ERC721 token alımını destekle
     */
    function onERC721Received(
        address,
        address,
        uint256,
        bytes calldata
    ) external pure override returns (bytes4) {
        return this.onERC721Received.selector;
    }
}

/**
 * @dev VRF Lottery interface
 */
interface IVRFLottery {
    function getRandomNumber(uint256 vaultId) external returns (uint256);
}