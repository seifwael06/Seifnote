const fs = require('fs');
const path = require('path');
const hre = require('hardhat');
async function main() {
  const contract = await (await hre.ethers.getContractFactory('Guestbook')).deploy();
  await contract.waitForDeployment();
  const artifact = await hre.artifacts.readArtifact('Guestbook');
  const output = { address: await contract.getAddress(), chainId: Number((await hre.ethers.provider.getNetwork()).chainId), abi: artifact.abi };
  fs.mkdirSync(path.join(__dirname, '../src'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../src/contract.json'), JSON.stringify(output, null, 2));
  fs.mkdirSync(path.join(__dirname, '../public'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../public/local-contract.json'), JSON.stringify({ address: output.address, chainId: output.chainId }, null, 2));
  console.log('Guestbook deployed to', output.address, 'on chain', output.chainId);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
