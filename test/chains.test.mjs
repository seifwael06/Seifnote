import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEPOLIA_RPC, FALLBACK_SEPOLIA_RPC, sepoliaConfig, withRpcFallback, initialNetwork, networkForPath, postPath, explorerTransaction } from '../src/chains.mjs';
import { switchWalletNetwork, SEPOLIA_NETWORK } from '../src/network.mjs';

const address = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
test('requires an address and deployment block for public read-only mode', () => {
  assert.match(sepoliaConfig({}).error, /not configured/);
  const config = sepoliaConfig({ VITE_SEPOLIA_CONTRACT_ADDRESS: address, VITE_SEPOLIA_DEPLOY_BLOCK: '234', VITE_SEPOLIA_RPC_URL: 'https://example.com' });
  assert.equal(config.address, address); assert.equal(config.deploymentBlock, 234); assert.equal(config.chainId, 11155111);
  assert.ok(sepoliaConfig({ VITE_SEPOLIA_CONTRACT_ADDRESS: address, VITE_SEPOLIA_DEPLOY_BLOCK: '123', VITE_SEPOLIA_RPC_URL: 'http://example.com' }).error);
  const deployed = sepoliaConfig({ VITE_SEPOLIA_CONTRACT_ADDRESS: '0x64cDBe871CDb6c276190A9112a1684a6D7a76151', VITE_SEPOLIA_DEPLOY_BLOCK: '12227337' });
  assert.equal(deployed.address, '0x64cDBe871CDb6c276190A9112a1684a6D7a76151');
  assert.equal(deployed.deploymentBlock, 12227337);
  assert.equal(deployed.rpc, DEFAULT_SEPOLIA_RPC);
  assert.equal(deployed.fallbackRpc, FALLBACK_SEPOLIA_RPC);
});
test('falls back to the secondary RPC when the primary historical query fails', async () => {
  const calls = [];
  const result = await withRpcFallback(async () => { calls.push('primary'); throw Object.assign(new Error('pruned history unavailable'), { code: 4444 }); }, async () => { calls.push('fallback'); return ['historical-log']; });
  assert.deepEqual(result, ['historical-log']);
  assert.deepEqual(calls, ['primary', 'fallback']);
});
test('preserves the fallback RPC error and attaches the original RPC failure', async () => {
  const primaryError = new Error('pruned history unavailable');
  const fallbackError = new Error('fallback unavailable');
  await assert.rejects(withRpcFallback(async () => { throw primaryError; }, async () => { throw fallbackError; }), error => error === fallbackError && error.primaryError === primaryError);
});
test('post URLs include network and contract, and explorer links only accept Sepolia hashes', () => {
  const path = postPath('sepolia', 12, address);
  assert.equal(path, `/post/sepolia/${address}/12`);
  assert.equal(networkForPath(path, 'local'), 'sepolia');
  assert.equal(networkForPath('/post/4', 'sepolia'), 'local');
  const hash = `0x${'a'.repeat(64)}`;
  assert.equal(explorerTransaction('sepolia', hash), `https://sepolia.etherscan.io/tx/${hash}`);
  assert.equal(explorerTransaction('local', hash), null);
  assert.equal(explorerTransaction('sepolia', 'fake'), null);
});
test('restores a saved Sepolia selection when the app is reinitialized', () => {
  assert.equal(initialNetwork('/', 'sepolia', 'local'), 'sepolia');
  assert.equal(initialNetwork('/', null, 'local'), 'local');
  assert.equal(initialNetwork('/', 'invalid', 'local'), 'local');
  assert.equal(initialNetwork(`/post/local/${address}/1`, 'sepolia', 'local'), 'local');
});
test('requests the Sepolia chain when switching networks', async () => {
  const calls = [];
  const wallet = { request: async request => { calls.push(request); return request.method === 'eth_chainId' ? '0xaa36a7' : null; } };
  assert.equal(await switchWalletNetwork(wallet, SEPOLIA_NETWORK), 11155111);
  assert.equal(calls[0].params[0].chainId, '0xaa36a7');
});
