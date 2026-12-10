import { isAddress } from 'ethers';
export const SEPOLIA_ID = 11155111;
export const LOCAL_ID = 31337;
export const NETWORK_PREFERENCE_KEY = 'seifnote-network';
export const DEFAULT_SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.blockreq.com/v1/rpc/public';
export const FALLBACK_SEPOLIA_RPC = 'https://ethereum-sepolia-rpc.publicnode.com';
export function initialNetwork(path, saved, fallback = 'local') {
  return networkForPath(path, saved === 'local' || saved === 'sepolia' ? saved : fallback);
}
export function networkForPath(path, fallback = 'local') {
  const match = path.match(/^\/post\/(local|sepolia)\//);
  return match ? match[1] : /^\/post\/\d+$/.test(path) ? 'local' : fallback;
}
export function postPath(network, id, address) { return `/post/${network}/${address}/${id}`; }
export function explorerTransaction(network, hash) {
  return network === 'sepolia' && /^0x[0-9a-fA-F]{64}$/.test(hash || '') ? `https://sepolia.etherscan.io/tx/${hash}` : null;
}
export function sepoliaConfig(env) {
  const rpc = env.VITE_SEPOLIA_RPC_URL || DEFAULT_SEPOLIA_RPC;
  const address = env.VITE_SEPOLIA_CONTRACT_ADDRESS || '';
  const rawBlock = env.VITE_SEPOLIA_DEPLOY_BLOCK;
  const deploymentBlock = rawBlock !== undefined && /^\d+$/.test(rawBlock) ? Number(rawBlock) : null;
  if (!isAddress(address) || deploymentBlock === null || !Number.isSafeInteger(deploymentBlock)) return { error: 'Sepolia is not configured yet. Set the contract address and deployment block; see the README.' };
  try { const parsed = new URL(rpc); if (parsed.protocol !== 'https:') throw Error(); } catch { return { error: 'The public Sepolia RPC URL must be an HTTPS URL.' }; }
  return { address, rpc, fallbackRpc: rpc === FALLBACK_SEPOLIA_RPC ? DEFAULT_SEPOLIA_RPC : FALLBACK_SEPOLIA_RPC, deploymentBlock, chainId: SEPOLIA_ID };
}

export async function withRpcFallback(primary, fallback) {
  try { return await primary(); }
  catch (primaryError) {
    try { return await fallback(); }
    catch (fallbackError) {
      fallbackError.primaryError = primaryError;
      throw fallbackError;
    }
  }
}
