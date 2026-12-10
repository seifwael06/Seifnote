// Compare an already-mined common block; the wallet can briefly lag behind.
export async function verifySameChain(wallet, rpc, chainId, pause = ms => new Promise(resolve => setTimeout(resolve, ms))) {
  let mismatch = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const [localChain, walletChain, localHead, walletHead] = await Promise.all([
        rpc.send('eth_chainId', []), wallet.request({ method: 'eth_chainId' }),
        rpc.send('eth_blockNumber', []), wallet.request({ method: 'eth_blockNumber' }),
      ]);
      if (Number(localChain) !== chainId || Number(walletChain) !== chainId) throw new Error('The selected MetaMask network or local blockchain has the wrong chain ID.');
      const common = Math.min(Number(BigInt(localHead)), Number(BigInt(walletHead)));
      if (!Number.isSafeInteger(common) || common < 0) throw new Error('Invalid block height');
      const height = `0x${common.toString(16)}`;
      const [localBlock, walletBlock] = await Promise.all([
        rpc.send('eth_getBlockByNumber', [height, false]),
        wallet.request({ method: 'eth_getBlockByNumber', params: [height, false] }),
      ]);
      if (localBlock?.hash && walletBlock?.hash) {
        if (localBlock.hash.toLowerCase() === walletBlock.hash.toLowerCase()) return;
        mismatch = true;
      }
    } catch (error) {
      if (error.message.includes('wrong chain ID')) throw error;
    }
    if (attempt < 2) await pause(300);
  }
  throw new Error(mismatch
    ? 'Could not verify that MetaMask and the website use the same blockchain: block hashes differ. Check the Hardhat Local RPC URL, then refresh and try again.'
    : 'Could not verify the local blockchain through MetaMask. Check that Hardhat Local is reachable, then try again.');
}

// Read the nonce from the node each time; a local node restart resets the chain.
export async function sendLocalPost({ wallet, rpc, signer, contract, account, chainId, message, onNonce = () => {}, onSend = () => {} }) {
  const walletChain = Number(await wallet.request({ method: 'eth_chainId' }));
  const selectedAccounts = await wallet.request({ method: 'eth_accounts' });
  if (walletChain !== chainId || !selectedAccounts[0] || selectedAccounts[0].toLowerCase() !== account.toLowerCase() || (await signer.getAddress()).toLowerCase() !== account.toLowerCase()) {
    throw new Error('The selected MetaMask account or network changed. Check it and try again.');
  }
  await verifySameChain(wallet, rpc, chainId);
  const [latestHex, pendingHex] = await Promise.all([
    rpc.send('eth_getTransactionCount', [account, 'latest']),
    rpc.send('eth_getTransactionCount', [account, 'pending']),
  ]);
  const latest = Number(BigInt(latestHex));
  const pending = Number(BigInt(pendingHex));
  if (!Number.isSafeInteger(latest) || !Number.isSafeInteger(pending) || latest < 0 || pending < latest) throw new Error('Could not determine a valid account nonce from the local blockchain.');
  if (pending !== latest) throw new Error('This account already has a pending transaction. Wait for it to finish before posting again.');
  onNonce(pending);
  // MetaMask still controls signing and confirmation. Some versions may
  // override this requested nonce, so a wallet-side mismatch remains possible.
  onSend();
  return contract.post(message, { nonce: pending });
}
