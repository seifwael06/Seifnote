import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HARDHAT_NETWORK, switchToHardhat, checkLocalNode } from '../src/network.mjs';

test('switches an existing network and checks the selected chain', async () => {
  const calls = [];
  const wallet = { request: async request => { calls.push(request); return request.method === 'eth_chainId' ? '0x7a69' : null; } };
  assert.equal(await switchToHardhat(wallet), 31337);
  assert.deepEqual(calls.map(c => c.method), ['wallet_switchEthereumChain', 'eth_chainId']);
  assert.deepEqual(calls[0].params, [{ chainId: '0x7a69' }]);
});
test('adds an unknown network and switches it when adding does not select it', async () => {
  const calls = []; let switches = 0;
  const wallet = { request: async request => {
    calls.push(request);
    if (request.method === 'wallet_switchEthereumChain' && ++switches === 1) throw Object.assign(new Error('Unknown'), { code: 4902 });
    if (request.method === 'eth_chainId') return switches === 1 ? '0x1' : '0x7a69';
  } };
  assert.equal(await switchToHardhat(wallet), 31337);
  assert.deepEqual(calls.map(c => c.method), ['wallet_switchEthereumChain', 'wallet_addEthereumChain', 'eth_chainId', 'wallet_switchEthereumChain', 'eth_chainId']);
  assert.deepEqual(calls[1].params, [HARDHAT_NETWORK]);
});
test('propagates a rejected request and does not add a network', async () => {
  const calls = []; const wallet = { request: async request => { calls.push(request); throw Object.assign(new Error('Rejected'), { code: 4001 }); } };
  await assert.rejects(switchToHardhat(wallet), { code: 4001 });
  assert.equal(calls.length, 1);
});
test('checks the RPC response and rejects an unexpected chain or offline node', async () => {
  let request;
  assert.equal(await checkLocalNode(async (url, options) => { request = { url, options }; return { ok: true, json: async () => ({ result: '0x7a69' }) }; }), true);
  assert.equal(request.url, 'http://127.0.0.1:8545');
  assert.equal(JSON.parse(request.options.body).method, 'eth_chainId');
  await assert.rejects(checkLocalNode(async () => ({ ok: true, json: async () => ({ result: '0x1' }) })));
  await assert.rejects(checkLocalNode(async () => { throw new Error('offline'); }));
});
