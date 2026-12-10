const { expect } = require('chai');
const { ethers, network } = require('hardhat');

describe('Local wallet transaction flow', function () {
  it('requests consecutive on-chain nonces for multiple posts after each cooldown', async function () {
    const { sendLocalPost } = await import('../src/transaction.mjs');
    const [account, second] = await ethers.getSigners();
    const book = await (await ethers.getContractFactory('Guestbook')).deploy();
    await book.waitForDeployment();
    let address = await account.getAddress();
    const requestedNonces = [];
    // A wallet-shaped EIP-1193 adapter records requests and uses the isolated
    // Hardhat test chain to execute the same ethers BrowserProvider flow.
    const wallet = { request: async ({ method, params = [] }) => {
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [address];
      if (method === 'eth_sendTransaction') requestedNonces.push(Number(params[0].nonce));
      return network.provider.send(method, params);
    } };
    const starts = [];
    for (const [index, user] of [account, second, account].entries()) {
      address = await user.getAddress();
      const signer = await new ethers.BrowserProvider(wallet).getSigner(address);
      const contract = new ethers.Contract(await book.getAddress(), (await ethers.getContractFactory('Guestbook')).interface, signer);
      starts.push(Number(await network.provider.send('eth_getTransactionCount', [address, 'latest'])));
      for (let i = 0; i < 2; i++) {
        if (i > 0) { await network.provider.send('evm_increaseTime', [60]); await network.provider.send('evm_mine'); }
        const tx = await sendLocalPost({ wallet, rpc: ethers.provider, signer, contract, account: address, chainId: 31337, message: `Wallet ${index} note ${i}` });
        await tx.wait();
      }
    }
    expect(requestedNonces).to.deep.equal([starts[0], starts[0] + 1, starts[1], starts[1] + 1, starts[2], starts[2] + 1]);
    expect((await book.getPosts()).map(post => post.message)).to.deep.equal(['Wallet 0 note 0', 'Wallet 0 note 1', 'Wallet 1 note 0', 'Wallet 1 note 1', 'Wallet 2 note 0', 'Wallet 2 note 1']);
  });
  it('rejects mismatched nodes and pending transactions before submitting', async function () {
    const { sendLocalPost } = await import('../src/transaction.mjs');
    const address = '0x0000000000000000000000000000000000000001';
    let submitted = false;
    const wallet = { request: async ({ method }) => method === 'eth_chainId' ? '0x7a69' : method === 'eth_accounts' ? [address] : method === 'eth_blockNumber' ? '0x1' : { hash: '0xbbb' } };
    const rpc = { send: async method => method === 'eth_chainId' ? '0x7a69' : method === 'eth_blockNumber' ? '0x1' : { hash: '0xaaa' } };
    const signer = { getAddress: async () => address };
    const contract = { post: async () => { submitted = true; } };
    const args = { wallet, rpc, signer, contract, account: address, chainId: 31337, message: 'Hello' };
    try { await sendLocalPost(args); expect.fail('expected mismatch'); } catch (error) { expect(error.message).to.include('block hashes differ'); }
    wallet.request = async ({ method }) => method === 'eth_chainId' ? '0x7a69' : method === 'eth_accounts' ? [address] : method === 'eth_blockNumber' ? '0x1' : { hash: '0xaaa' };
    rpc.send = async (method, params) => method === 'eth_chainId' ? '0x7a69' : method === 'eth_blockNumber' ? '0x1' : method === 'eth_getTransactionCount' ? (params[1] === 'pending' ? '0x2' : '0x1') : { hash: '0xaaa' };
    try { await sendLocalPost(args); expect.fail('expected pending'); } catch (error) { expect(error.message).to.include('pending transaction'); }
    expect(submitted).to.equal(false);
  });
  it('uses the common wallet height and retries a temporarily missing block', async function () {
    const { verifySameChain } = await import('../src/transaction.mjs');
    let attempts = 0; const heights = [];
    const rpc = { send: async method => method === 'eth_chainId' ? '0x7a69' : method === 'eth_blockNumber' ? '0x10' : { hash: '0xabc' } };
    const wallet = { request: async ({ method, params }) => {
      if (method === 'eth_chainId') return '0x7a69';
      if (method === 'eth_blockNumber') return '0xf';
      heights.push(params[0]); return ++attempts === 1 ? null : { hash: '0xabc' };
    } };
    await verifySameChain(wallet, rpc, 31337, async () => {});
    expect(heights).to.deep.equal(['0xf', '0xf']);
  });
});
