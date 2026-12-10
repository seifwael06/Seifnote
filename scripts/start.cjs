const { spawn } = require('child_process');
const http = require('http');
const net = require('net');
const fs = require('fs');
const path = require('path');
const hardhat = path.join(__dirname, '../node_modules/hardhat/internal/cli/cli.js');
const vite = path.join(__dirname, '../node_modules/vite/bin/vite.js');
const children = [];
function run(file, args) { const p = spawn(process.execPath, [file, ...args], { stdio: 'inherit', cwd: path.join(__dirname, '..') }); children.push(p); return p; }
function stop(code = 0) { for (const p of children) if (!p.killed) p.kill(); process.exit(code); }
process.on('SIGINT', () => stop()); process.on('SIGTERM', () => stop());
async function ready() {
  for (let i = 0; i < 80; i++) {
    if (children[0].exitCode !== null) throw Error('Hardhat node exited. Check whether port 8545 is already in use.');
    const ok = await new Promise(resolve => { const req = http.request({ host: '127.0.0.1', port: 8545, method: 'POST', headers: { 'Content-Type': 'application/json' }, timeout: 500 }, res => { res.resume(); resolve(res.statusCode === 200); }); req.on('error', () => resolve(false)); req.on('timeout', () => { req.destroy(); resolve(false); }); req.end(JSON.stringify({ jsonrpc: '2.0', method: 'eth_chainId', params: [], id: 1 })); });
    if (ok) return; await new Promise(r => setTimeout(r, 250));
  }
  throw Error('Timed out waiting for the local blockchain.');
}
async function main() {
  if (!fs.existsSync(hardhat) || !fs.existsSync(vite)) throw Error('Dependencies are missing. Run npm install in the project folder first.');
  await new Promise((resolve, reject) => { const probe = net.createServer(); probe.once('error', () => reject(Error('Port 8545 is already in use. Stop the other process before starting.'))); probe.listen(8545, '127.0.0.1', () => probe.close(resolve)); });
  console.log('Starting a fresh local blockchain...');
  const node = run(hardhat, ['node', '--hostname', '127.0.0.1']);
  await ready();
  if (node.exitCode !== null) throw Error('Hardhat node could not start.');
  const deploy = run(hardhat, ['run', 'scripts/deploy.cjs', '--network', 'localhost']);
  const code = await new Promise(resolve => deploy.on('exit', resolve));
  if (code !== 0) throw Error('Contract deployment failed.');
  console.log('\nOpen http://127.0.0.1:5173/ — keep this terminal open.');
  const server = run(vite, ['--host', '127.0.0.1']);
  server.on('exit', code => stop(code || 0));
  node.on('exit', code => { console.error('Local blockchain stopped.'); stop(code || 1); });
}
main().catch(error => { console.error(error.message); stop(1); });
