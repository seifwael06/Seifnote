// Hardhat's local node is configured in hardhat.config.cjs.
export const HARDHAT_NETWORK = {
  chainId: '0x7a69',
  chainName: 'Hardhat Local',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['http://127.0.0.1:8545'],
};

export const SEPOLIA_NETWORK = {
  chainId: '0xaa36a7', chainName: 'Sepolia',
  nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
};

export async function switchWalletNetwork(wallet, network) {
  if (!wallet) throw new Error('MetaMask was not found. Install it and refresh the page.');
  try {
    await wallet.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: network.chainId }] });
  } catch (error) {
    if (error.code !== 4902 && error.data?.originalError?.code !== 4902) throw error;
    await wallet.request({ method: 'wallet_addEthereumChain', params: [network] });
    if (Number(await wallet.request({ method: 'eth_chainId' })) !== Number(network.chainId)) await wallet.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: network.chainId }] });
  }
  const chain = Number(await wallet.request({ method: 'eth_chainId' }));
  if (chain !== Number(network.chainId)) throw new Error('MetaMask did not switch networks. Please select the correct network and try again.');
  return chain;
}

export async function switchToHardhat(wallet) {
  return switchWalletNetwork(wallet, HARDHAT_NETWORK);
}

export async function checkLocalNode(fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetchImpl(HARDHAT_NETWORK.rpcUrls[0], {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }), signal: controller.signal,
    });
    if (!response.ok) throw new Error('Node did not respond successfully.');
    const data = await response.json();
    if (data.error || Number(data.result) !== 31337) throw new Error('The local node returned a different chain ID.');
    return true;
  } finally { clearTimeout(timer); }
}
