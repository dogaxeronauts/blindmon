// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./NFTVault.sol";

/**
 * @title VaultAuction
 * @dev 10 dakikalık açık artırma sistemi
 */
contract VaultAuction is Ownable, ReentrancyGuard {
    struct Auction {
        uint256 auctionId;
        address vaultAddress;
        address creator;
        uint256 startingPrice;
        uint256 currentBid;
        address currentBidder;
        uint256 startTime;
        uint256 endTime;
        bool ended;
        bool vaultTransferred;
    }

    struct Bid {
        address bidder;
        uint256 amount;
        uint256 timestamp;
    }

    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => Bid[]) public auctionBids;
    mapping(address => uint256) public pendingReturns;
    
    uint256 public auctionCount;
    uint256 public constant AUCTION_DURATION = 10 minutes;
    uint256 public constant MIN_BID_INCREMENT = 0.001 ether; // Minimum artış
    uint256 public platformFeePercent = 5; // %5 platform ücreti

    constructor() Ownable(msg.sender) {}

    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed vaultAddress,
        address indexed creator,
        uint256 startingPrice,
        uint256 endTime
    );

    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount,
        uint256 timestamp
    );

    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner,
        uint256 winningBid
    );

    event VaultTransferred(
        uint256 indexed auctionId,
        address indexed winner,
        address indexed vaultAddress
    );

    /**
     * @dev Yeni auction başlat
     */
    function createAuction(
        address _vaultAddress,
        uint256 _startingPrice
    ) external returns (uint256 auctionId) {
        require(_vaultAddress != address(0), "Invalid vault address");
        require(_startingPrice > 0, "Starting price must be > 0");
        
        // Vault'un geçerliliğini kontrol et
        NFTVault vault = NFTVault(_vaultAddress);
        require(vault.owner() == msg.sender, "Not vault owner");
        require(vault.getNFTCount() > 0, "Vault has no NFTs");
        
        auctionCount++;
        auctionId = auctionCount;
        
        uint256 endTime = block.timestamp + AUCTION_DURATION;
        
        auctions[auctionId] = Auction({
            auctionId: auctionId,
            vaultAddress: _vaultAddress,
            creator: msg.sender,
            startingPrice: _startingPrice,
            currentBid: 0,
            currentBidder: address(0),
            startTime: block.timestamp,
            endTime: endTime,
            ended: false,
            vaultTransferred: false
        });

        emit AuctionCreated(auctionId, _vaultAddress, msg.sender, _startingPrice, endTime);
        
        return auctionId;
    }

    /**
     * @dev Auction'a teklif ver
     */
    function placeBid(uint256 _auctionId) external payable nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.auctionId != 0, "Auction does not exist");
        require(block.timestamp < auction.endTime, "Auction ended");
        require(msg.value > auction.currentBid, "Bid too low");
        
        // İlk teklif başlangıç fiyatından yüksek olmalı
        if (auction.currentBid == 0) {
            require(msg.value >= auction.startingPrice, "Bid below starting price");
        } else {
            require(
                msg.value >= auction.currentBid + MIN_BID_INCREMENT,
                "Bid increment too low"
            );
        }

        // Önceki en yüksek teklifi veren kişiye parasını geri verme için kaydet
        if (auction.currentBidder != address(0)) {
            pendingReturns[auction.currentBidder] += auction.currentBid;
        }

        // Yeni en yüksek teklifi kaydet
        auction.currentBid = msg.value;
        auction.currentBidder = msg.sender;

        // Bid history'e ekle
        auctionBids[_auctionId].push(Bid({
            bidder: msg.sender,
            amount: msg.value,
            timestamp: block.timestamp
        }));

        emit BidPlaced(_auctionId, msg.sender, msg.value, block.timestamp);
    }

    /**
     * @dev Auction'ı sonlandır
     */
    function endAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.auctionId != 0, "Auction does not exist");
        require(block.timestamp >= auction.endTime, "Auction not yet ended");
        require(!auction.ended, "Auction already ended");

        auction.ended = true;

        if (auction.currentBidder != address(0)) {
            // Vault'u kazanana transfer et
            transferVaultToWinner(_auctionId);
            
            // Platform ücreti ve yaratıcıya ödeme
            uint256 platformFee = (auction.currentBid * platformFeePercent) / 100;
            uint256 creatorPayment = auction.currentBid - platformFee;
            
            pendingReturns[auction.creator] += creatorPayment;
            pendingReturns[owner()] += platformFee;
        }

        emit AuctionEnded(_auctionId, auction.currentBidder, auction.currentBid);
    }

    /**
     * @dev Vault'u kazanana transfer et
     */
    function transferVaultToWinner(uint256 _auctionId) internal {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.currentBidder != address(0), "No winner");
        require(!auction.vaultTransferred, "Vault already transferred");

        auction.vaultTransferred = true;

        // Vault kontratında kazananı set et
        NFTVault vault = NFTVault(auction.vaultAddress);
        vault.setWinner(auction.currentBidder);

        emit VaultTransferred(_auctionId, auction.currentBidder, auction.vaultAddress);
    }

    /**
     * @dev Bekleyen ödemeni çek
     */
    function withdraw() external nonReentrant {
        uint256 amount = pendingReturns[msg.sender];
        require(amount > 0, "No pending returns");

        pendingReturns[msg.sender] = 0;
        
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Withdrawal failed");
    }

    /**
     * @dev Auction bilgilerini getir
     */
    function getAuction(uint256 _auctionId) external view returns (Auction memory) {
        return auctions[_auctionId];
    }

    /**
     * @dev Auction'daki tüm teklifleri getir
     */
    function getAuctionBids(uint256 _auctionId) external view returns (Bid[] memory) {
        return auctionBids[_auctionId];
    }

    /**
     * @dev Aktif auction'ları getir
     */
    function getActiveAuctions() external view returns (Auction[] memory) {
        uint256 activeCount = 0;
        
        // Aktif auction sayısını say
        for (uint256 i = 1; i <= auctionCount; i++) {
            if (!auctions[i].ended && block.timestamp < auctions[i].endTime) {
                activeCount++;
            }
        }
        
        // Aktif auction'ları topla
        Auction[] memory activeAuctions = new Auction[](activeCount);
        uint256 index = 0;
        
        for (uint256 i = 1; i <= auctionCount; i++) {
            if (!auctions[i].ended && block.timestamp < auctions[i].endTime) {
                activeAuctions[index] = auctions[i];
                index++;
            }
        }
        
        return activeAuctions;
    }

    /**
     * @dev Kullanıcının auction'larını getir
     */
    function getUserAuctions(address user) external view returns (Auction[] memory) {
        uint256 userAuctionCount = 0;
        
        // Kullanıcının auction sayısını say
        for (uint256 i = 1; i <= auctionCount; i++) {
            if (auctions[i].creator == user) {
                userAuctionCount++;
            }
        }
        
        // Kullanıcının auction'larını topla
        Auction[] memory userAuctions = new Auction[](userAuctionCount);
        uint256 index = 0;
        
        for (uint256 i = 1; i <= auctionCount; i++) {
            if (auctions[i].creator == user) {
                userAuctions[index] = auctions[i];
                index++;
            }
        }
        
        return userAuctions;
    }

    /**
     * @dev Platform ücreti oranını güncelle (sadece owner)
     */
    function updatePlatformFee(uint256 _newFeePercent) external onlyOwner {
        require(_newFeePercent <= 10, "Fee too high"); // Max %10
        platformFeePercent = _newFeePercent;
    }

    /**
     * @dev Emergency: Auction'ı iptal et (sadece owner)
     */
    function emergencyCancelAuction(uint256 _auctionId) external onlyOwner {
        Auction storage auction = auctions[_auctionId];
        require(!auction.ended, "Auction already ended");
        
        auction.ended = true;
        
        // En yüksek teklifi verene parasını geri ver
        if (auction.currentBidder != address(0)) {
            pendingReturns[auction.currentBidder] += auction.currentBid;
        }
    }
}