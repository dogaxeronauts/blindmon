// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TestNFT
 * @dev Test için basit NFT kontratı
 */
contract TestNFT is ERC721, Ownable {
    uint256 private _tokenIds;

    constructor() ERC721("Test NFT Collection", "TEST") Ownable(msg.sender) {}

    /**
     * @dev Yeni NFT mint et
     */
    function mint(address to) external onlyOwner returns (uint256) {
        _tokenIds++;
        uint256 newTokenId = _tokenIds;
        _mint(to, newTokenId);
        return newTokenId;
    }

    /**
     * @dev Batch mint
     */
    function batchMint(address to, uint256 amount) external onlyOwner {
        for (uint256 i = 0; i < amount; i++) {
            _tokenIds++;
            uint256 newTokenId = _tokenIds;
            _mint(to, newTokenId);
        }
    }

    /**
     * @dev Public mint (herkes mint edebilir)
     */
    function publicMint() external returns (uint256) {
        _tokenIds++;
        uint256 newTokenId = _tokenIds;
        _mint(msg.sender, newTokenId);
        return newTokenId;
    }

    /**
     * @dev Toplam supply
     */
    function totalSupply() external view returns (uint256) {
        return _tokenIds;
    }
}