// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract Guestbook {
    struct Post { uint256 id; address sender; string message; uint256 timestamp; }
    Post[] private posts;
    mapping(address => uint256) public lastPostedAt;
    mapping(address => bool) public hasPosted;
    event PostCreated(uint256 indexed id, address indexed sender, string message, uint256 timestamp);

    function post(string calldata message) external {
        bytes calldata content = bytes(message);
        require(content.length <= 200, "Message exceeds 200 bytes");
        bool visible;
        for (uint256 i = 0; i < content.length;) {
            uint8 a = uint8(content[i]);
            if (a <= 32) { i++; continue; }
            // Common Unicode whitespace encoded in UTF-8 (including no-break spaces).
            if (i + 1 < content.length && a == 0xc2 && (uint8(content[i+1]) == 0x85 || uint8(content[i+1]) == 0xa0)) { i += 2; continue; }
            if (i + 2 < content.length) {
                uint8 b = uint8(content[i+1]); uint8 c = uint8(content[i+2]);
                if ((a == 0xe1 && b == 0x9a && c == 0x80) || (a == 0xe2 && b == 0x80 && ((c >= 0x80 && c <= 0x8a) || c == 0xa8 || c == 0xa9 || c == 0xaf)) || (a == 0xe2 && b == 0x81 && c == 0x9f) || (a == 0xe3 && b == 0x80 && c == 0x80) || (a == 0xef && b == 0xbb && c == 0xbf)) { i += 3; continue; }
            }
            visible = true; break;
        }
        require(visible, "Message cannot be empty");
        require(!hasPosted[msg.sender] || block.timestamp >= lastPostedAt[msg.sender] + 60, "Please wait 60 seconds between posts");
        uint256 id = posts.length;
        posts.push(Post(id, msg.sender, message, block.timestamp));
        lastPostedAt[msg.sender] = block.timestamp;
        hasPosted[msg.sender] = true;
        emit PostCreated(id, msg.sender, message, block.timestamp);
    }
    function getPosts() external view returns (Post[] memory) { return posts; }
    function getPost(uint256 id) external view returns (Post memory) {
        require(id < posts.length, "Post not found");
        return posts[id];
    }
}
