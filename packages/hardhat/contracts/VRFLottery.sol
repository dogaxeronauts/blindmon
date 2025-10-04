// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title VRFLottery
 * @dev Güvenli rastgele sayı üretimi için basit implementasyon
 * Not: Production'da Chainlink VRF kullanılmalı
 */
contract VRFLottery is Ownable, ReentrancyGuard {
    
    mapping(uint256 => bool) public usedNonces;
    mapping(address => bool) public authorizedContracts;
    
    uint256 private nonce;
    
    event RandomNumberGenerated(uint256 indexed vaultId, uint256 randomNumber);
    
    modifier onlyAuthorized() {
        require(authorizedContracts[msg.sender], "Not authorized");
        _;
    }
    
    constructor() Ownable(msg.sender) {
        nonce = block.timestamp;
    }
    
    /**
     * @dev Kontrat yetkilendirmesi
     */
    function authorizeContract(address _contract) external onlyOwner {
        authorizedContracts[_contract] = true;
    }
    
    /**
     * @dev Kontrat yetkisini kaldır
     */
    function revokeContract(address _contract) external onlyOwner {
        authorizedContracts[_contract] = false;
    }
    
    /**
     * @dev Rastgele sayı üret (sadece yetkili kontratlar)
     * Not: Bu basit implementasyon - production'da Chainlink VRF kullanın
     */
    function getRandomNumber(uint256 vaultId) external onlyAuthorized returns (uint256) {
        nonce++;
        
        uint256 randomNumber = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            msg.sender,
            vaultId,
            nonce,
            blockhash(block.number - 1)
        )));
        
        emit RandomNumberGenerated(vaultId, randomNumber);
        
        return randomNumber;
    }
    
    /**
     * @dev Pseudo-random sayı üret (view function - test için)
     */
    function getPseudoRandomNumber(uint256 vaultId) external view returns (uint256) {
        return uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            vaultId,
            nonce
        )));
    }
}

/**
 * @title ChainlinkVRFLottery
 * @dev Production için Chainlink VRF implementasyonu
 * Bu kontrat production'da kullanılmalı
 */
/*
import "@chainlink/contracts/src/v0.8/VRFConsumerBase.sol";

contract ChainlinkVRFLottery is VRFConsumerBase, Ownable {
    bytes32 internal keyHash;
    uint256 internal fee;
    
    mapping(bytes32 => uint256) public requestToVaultId;
    mapping(uint256 => uint256) public vaultToRandomNumber;
    mapping(address => bool) public authorizedContracts;
    
    event RandomNumberGenerated(uint256 indexed vaultId, uint256 randomNumber);
    
    constructor()
        VRFConsumerBase(
            0xdD3782915140c8f3b190B5D67eAc6dc5760C46E9, // VRF Coordinator
            0xa36085F69e2889c224210F603D836748e7dC0088  // LINK Token
        )
    {
        keyHash = 0x6c3699283bda56ad74f6b855546325b68d482e983852a7a82979cc4807b641f4;
        fee = 0.1 * 10 ** 18; // 0.1 LINK
    }
    
    function getRandomNumber(uint256 vaultId) external onlyAuthorized returns (bytes32 requestId) {
        require(LINK.balanceOf(address(this)) >= fee, "Not enough LINK");
        requestId = requestRandomness(keyHash, fee);
        requestToVaultId[requestId] = vaultId;
    }
    
    function fulfillRandomness(bytes32 requestId, uint256 randomness) internal override {
        uint256 vaultId = requestToVaultId[requestId];
        vaultToRandomNumber[vaultId] = randomness;
        emit RandomNumberGenerated(vaultId, randomness);
    }
}
*/