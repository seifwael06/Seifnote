// Run only when deliberately deploying to Sepolia, never during npm start.
const fs = require('fs');
const path = require('path');
const hre = require('hardhat');
async function main() {
  if (hre.network.name !== 'sepolia') throw new Error('This script only deploys to Sepolia.');
  if (!process.env.SEPOLIA_PRIVATE_KEY) throw new Error('Set SEPOLIA_PRIVATE_KEY in this terminal for a separate Sepolia-only test wallet.');
  const address = new hre.ethers.Wallet(process.env.SEPOLIA_PRIVATE_KEY).address.toLowerCase();
  // Hardhat's default mnemonic and its derived addresses are public knowledge.
  const mnemonic = 'test test test test test test test test test test test junk';
  for (let i = 0; i < 100; i++) {
    if (hre.ethers.HDNodeWallet.fromPhrase(mnemonic, undefined, `m/44'/60'/0'/0/${i}`).address.toLowerCase() === address) throw new Error('Refusing to deploy with a publicly known Hardhat development account. Use a separate testnet wallet.');
  }
  const network = await hre.ethers.provider.getNetwork();
  if (network.chainId !== 11155111n) throw new Error('The RPC endpoint is not Sepolia.');
  const [signer] = await hre.ethers.getSigners();
  const contract = await (await hre.ethers.getContractFactory('Guestbook', signer)).deploy();
  const receipt = await contract.deploymentTransaction().wait();
  const output = { chainId: 11155111, address: await contract.getAddress(), deploymentBlock: receipt.blockNumber, transactionHash: receipt.hash };
  fs.writeFileSync(path.join(__dirname, '../sepolia-deployment.json'), JSON.stringify(output, null, 2) + '\n');
  console.log('Sepolia deployment complete:', output.address);
  console.log('Deployment block:', output.deploymentBlock);
  console.log('Public configuration saved in sepolia-deployment.json. Add its address and deploymentBlock to your VITE_ settings.');
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
