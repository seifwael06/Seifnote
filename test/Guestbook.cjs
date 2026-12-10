const { expect } = require('chai');
const { ethers, network } = require('hardhat');
describe('Guestbook', function () {
  let book, alice, bob;
  beforeEach(async function () { [alice, bob] = await ethers.getSigners(); book = await (await ethers.getContractFactory('Guestbook')).deploy(); await book.waitForDeployment(); });
  async function rejects(promise, text) { try { await promise; expect.fail('Expected transaction to revert'); } catch (e) { expect(e.message).to.include(text); } }
  it('stores a message, wallet, timestamp and unique ID', async function () {
    const receipt = await (await book.post('Hello chain')).wait(); const block = await ethers.provider.getBlock(receipt.blockNumber);
    const post = await book.getPost(0); expect(post.id).to.equal(0n); expect(post.sender).to.equal(alice.address); expect(post.message).to.equal('Hello chain'); expect(post.timestamp).to.equal(BigInt(block.timestamp));
  });
  it('rejects empty and whitespace-only messages', async function () { await rejects(book.post(''), 'Message cannot be empty'); await rejects(book.post(' \t\n\r'), 'Message cannot be empty'); await rejects(book.post('\u00a0\u2003'), 'Message cannot be empty'); });
  it('accepts 200 bytes and rejects more, including multibyte text', async function () { await book.post('x'.repeat(200)); await rejects(book.connect(bob).post('é'.repeat(101)), 'Message exceeds 200 bytes'); });
  it('enforces cooldown independently and permits posting after 60 seconds', async function () {
    const receipt = await (await book.post('First')).wait(); await rejects(book.post('Too soon'), 'Please wait 60 seconds'); await book.connect(bob).post('Other wallet');
    const block = await ethers.provider.getBlock(receipt.blockNumber); await network.provider.send('evm_setNextBlockTimestamp', [block.timestamp + 60]); await book.post('Again');
    const posts = await book.getPosts(); expect(posts.length).to.equal(3); expect(posts[1].sender).to.equal(bob.address); expect(posts[2].id).to.equal(2n);
  });
  it('retrieves all posts and rejects an invalid post ID', async function () { await book.post('One'); await book.connect(bob).post('Two'); expect((await book.getPosts()).map(p => p.message)).to.deep.equal(['One', 'Two']); expect((await book.getPost(1)).message).to.equal('Two'); await rejects(book.getPost(2), 'Post not found'); });
});
