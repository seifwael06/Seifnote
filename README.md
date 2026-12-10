# SeifNote: a blockchain guestbook

## A. Project overview

SeifNote is a small public guestbook. Visitors connect a MetaMask wallet and write notes. A Solidity smart contract checks and stores each note, its writer's address, an ID and a timestamp. Select the local Hardhat chain or the optional public Sepolia testnet. Anyone with access to the selected chain can read notes without connecting a wallet. It demonstrates a shared record without relying on a conventional application database; it is a learning project, not a production service.

React draws the pages, React Router changes pages, and Vite runs the development website. ethers.js reads the contract and asks MetaMask to sign writes. MetaMask sends the signed transaction to the selected network, Hardhat Local or Sepolia. Hardhat runs the blockchain, compiles and deploys the Solidity contract, and runs the contract tests. The browser reads posts directly from the selected chain; it retrieves transaction hashes from contract events.

**Hardhat uses simulated ETH and Sepolia uses free test ETH. Do not use real cryptocurrency.** This project never asks for your personal recovery phrase or private key. Never enter either into a website or share it with anyone.

## B. Installation

1. Install a current Node.js LTS release (Node 22 or 24) from https://nodejs.org/ and the MetaMask browser extension from https://metamask.io/. Hardhat 2 may warn or behave unexpectedly with non-LTS Node versions such as Node 25. A desktop Chromium-based browser or Firefox with MetaMask is recommended.
2. Open the `WEB3` project folder in File Explorer. Click the address bar, type `powershell`, and press Enter. The terminal opens in the project folder. Alternatively, open the folder in VS Code and choose **Terminal → New Terminal**. For every command below, use a terminal whose current folder is this project folder, the one containing `package.json`.
3. Check the tools:

   ```powershell
   node --version
   npm --version
   ```

   Each should print a version. If either command is missing, install Node.js LTS and reopen the terminal.
4. In the project folder, install the packages (internet access is required):

   ```powershell
   npm install
   ```

   This downloads the React, Hardhat and other packages listed in `package.json`. The first compilation also downloads the Solidity compiler. Wait for the prompt to return. The exact top-level package versions are pinned.

## C. How to start the project

1. Turn on your laptop. Open the project folder and open a PowerShell terminal there as described above.
2. The first time, run `npm install` as above. Then run:

   ```powershell
   npm start
   ```

   One terminal is enough. The script starts a fresh Hardhat node, deploys the contract, writes its address and ABI to `src/contract.json` and its local address to `public/local-contract.json`, and starts Vite. Wait for the deployment address and Vite's ready message. **Keep this terminal open.**
3. Open **http://127.0.0.1:5173/** in the browser with MetaMask. You should see the SeifNote guestbook and an empty community board. Configure MetaMask below before posting. The node is at `http://127.0.0.1:8545`.

### Separate commands (fallback)

Open two terminals in the same project folder. In terminal 1 run `npm run node` and leave it running. In terminal 2 run `npm run deploy`; after it finishes, run `npm run dev` in that same terminal. Leave both terminals open. Deploy again whenever you start a fresh node. If the deployment configuration changes while Vite is already running, refresh the browser.

## D. MetaMask configuration

### Quick setup: switch networks from the website

1. Start the project with `npm start` in the project folder and leave that terminal open. Open http://127.0.0.1:5173/ and connect your wallet. Choose Hardhat Local in the website network selector. If MetaMask is on another network, click the switch button in the warning and approve the request in MetaMask.
2. If Hardhat Local is not yet in MetaMask, MetaMask asks you to add it using the settings below. Approve the add request, then approve a switch request if one appears. If you cancel or missed a prompt, click **Switch to Hardhat Local** beside the warning to try again. If MetaMask says a request is pending, open its extension and respond to the existing request.
3. The network selector and label show which guestbook you are viewing. If the node is unavailable, the website displays an error. Start the local project and check the terminal; do not start a second node if one is already running.
4. Import a **funded Hardhat test account**, as described in step 3 below, and select it in MetaMask. Connecting an existing personal wallet does not automatically give that wallet simulated ETH. These are publicly known test keys: never use them with real money and never share or enter your personal recovery phrase or private key.

### Manual network and test-account setup

1. Open the MetaMask extension from your browser's extensions menu. Unlock it normally. Do not reveal your personal recovery phrase.
2. In MetaMask's network selector, choose to add a custom network (enable test networks if needed). Enter:

   | Field | Value |
   | --- | --- |
   | Network name | Hardhat Local |
   | RPC URL | `http://127.0.0.1:8545` |
   | Chain ID | `31337` |
   | Currency symbol | `ETH` |
   | Block explorer URL | Leave blank |

   Save and select it. Menu wording may differ between MetaMask versions.
3. The terminal running Hardhat prints 20 **publicly known, disposable test accounts and private keys**, each funded with simulated ETH. In MetaMask's account menu choose **Add account or hardware wallet → Import account**, select private key, and paste the private key for Hardhat account #0 from that terminal. Repeat for account #1 to test two writers. The printed test keys are public: **never use them on a public network or with real funds**. Do not import your personal private key into this project.
4. Select the imported account and Hardhat Local. Its simulated ETH is automatically provided by Hardhat; no purchase or faucet is necessary. Switch accounts using MetaMask's account selector. If the new account is not visible to the website, use MetaMask's connected-sites/account permissions to grant it access.
5. Open the guestbook, click **Connect wallet**, and approve the connection in MetaMask. To publish, click **Post your note**, review the MetaMask transaction and confirm. A transaction needs simulated gas even though it costs no real money on this local chain.

Use the **Dark mode** button in the navigation to switch to a dark blue theme. Select **Light mode** to switch back. Your choice is saved in your browser.

## E. How to use the website

1. Click **Connect wallet**, choose an imported test account, and approve. A shortened address appears in the navigation. **Disconnect** forgets the connection in this tab; MetaMask may still remember site permissions. Revoke those in MetaMask's connected-sites settings if desired.
2. Write a note in the box. The counter measures UTF-8 **bytes**, not visual characters: ASCII letters use one byte, while accented characters and emoji may use more. The contract permits at most 200 bytes; this conservative limit ensures no message exceeds 200 characters. Empty or whitespace-only notes are rejected.
3. Click **Post your note** and confirm in MetaMask. Wait for the confirmation indicator. A success message appears after the transaction is mined.
4. The note appears on the community board with a shortened address and date. The board refreshes periodically.
5. Type part of a message or a full or partial wallet address into the search box. Matching notes remain visible; a friendly message appears if none match.
6. Select **Newest first** or **Oldest first**. Notes are sorted by timestamp, with their on-chain ID used as a tie-breaker.
7. With more than six matching notes, use **Previous** and **Next** under the cards; the page number is shown.
8. Open **My posts** to see only the selected connected wallet's notes. Switch accounts in MetaMask to change the view.
9. Select **View note** on a card to see its individual page, full sender address, timestamp, transaction hash and local transaction details.
10. Click **Copy post link** to copy the current URL. A localhost link works only on a machine that can access this running website and matching blockchain; it is not a public share link. The browser address bar can also be copied.
11. On the note page, the local transaction section shows the transaction's block, sender and destination. No external block explorer is configured for this private local network.
12. After posting, the button shows a countdown. The contract independently enforces at least 60 seconds between posts by the same wallet. Wait until the countdown ends before posting again.
13. Switch to the second imported account in MetaMask. It can post immediately even if the first wallet is waiting. Switch back to see the first wallet's My Posts. MetaMask must have granted the site access to both accounts.

## F. Stop, restart and reset

With the one-command method, press **Ctrl+C** in the terminal running `npm start`. This stops the website and node. With the separate-terminal method, press **Ctrl+C** in each terminal. The next day, open the folder and run `npm start` again. It starts a new in-memory chain and deploys a new contract automatically. **All previous local messages and transactions are lost whenever the node stops.** Stopping just Vite does not erase a still-running node. To reset for a fresh demonstration, stop the node and run `npm start` again. MetaMask may need its activity/nonce reset after this (see troubleshooting).

## G. Troubleshooting

### If MetaMask still says the nonce is too high

Do not restart the local blockchain to fix this: restarting erases its messages. Before each post, the site reads the next nonce directly from the running local node and displays it while MetaMask is asking you to confirm. The site compares a block at a height both connections report, retries temporary failures, and prevents repeated clicks in the same tab. MetaMask controls signing and may ignore the nonce requested by a website, so the site cannot guarantee that it will use that number automatically.

1. Keep the existing project terminal open. Refresh the website, verify MetaMask is on Hardhat Local at `http://127.0.0.1:8545`, and select the same funded test account.
2. Write your message and click **Post your note** once. Read the number in the site's message: “The local blockchain expects nonce …”. This is the next nonce for that account at that moment; it changes after each successful transaction. If another transaction is pending, wait for it to finish first.
3. In the MetaMask confirmation window, open **Show advanced details**. Find **Custom nonce** and enter the number shown by the site if it differs from MetaMask's value. Review the rest of the transaction and confirm. See [MetaMask's custom nonce instructions](https://support.metamask.com/transactions-and-gas/transactions/how-to-customize-a-transaction-nonce/) if your extension looks different.
4. Wait until the note appears, then wait for the 60-second countdown before posting again. Repeat with the newly displayed number if necessary. Do not send another transaction from the same account in another tab or app while a confirmation is open.

Hardhat's default chain ID, 31337, is also assigned to GoChain Testnet. The ID alone does not prove a nonce problem, but it can make a wallet's network selection confusing. The site now compares a block from each connection before sending. Do not point MetaMask at a public GoChain RPC. Changing this project's chain ID would require starting a new chain and losing current local messages, so this version keeps the existing ID. Restarting the in-memory node resets its transaction history and nonce; the site reads the new value, but MetaMask may still need its own activity reset or a manual custom nonce.

If the site cannot verify the connection, confirm both the selected MetaMask account and the Hardhat Local RPC URL. The site retries if the wallet temporarily has not received a block; a persistent mismatch or unavailable response blocks submission because chain ID alone does not identify a blockchain. Refresh the website and try again without stopping the node.

If MetaMask reports a failure but the note appears, do not immediately send it again. Open the note and check its transaction hash and local block details, and compare them with MetaMask's activity. A wallet's status may disagree with the chain after a delayed or uncertain response; a successful on-chain receipt establishes that the transaction was recorded. If a transaction was sent but the site cannot confirm its receipt, it shows an unknown status instead of claiming the transaction failed. The site cannot change MetaMask's own activity status.

- **MetaMask cannot connect:** Make sure the extension is installed, unlocked, and allowed on `http://127.0.0.1:5173`. Refresh the page, reopen MetaMask and approve the connection. Check its connected-sites permissions. Disconnect in the app and reconnect if necessary.
- **Wrong network:** Click **Switch to Hardhat Local** and approve MetaMask's requests. If you cancelled, click it again; if a request is already pending, open MetaMask and respond. Alternatively select Hardhat Local in MetaMask and check its RPC URL and chain ID against section D. Keep the node running.
- **Insufficient test ETH:** Select an imported Hardhat account, not a personal account. Restart the node for fresh funded test accounts, then reset MetaMask's local activity if necessary. This erases local posts.
- **Transaction failed:** Read the message, make sure the network is correct, the node is running, the message fits the byte limit, and the cooldown has expired. Confirm in MetaMask and check its activity. Rejecting a prompt cancels the transaction.
- **Smart contract not found:** Run `npm start` or, with the node running, `npm run deploy`, then refresh the browser. Ensure MetaMask and the project point to the same local network.
- **Website does not open:** Confirm Vite reports it is ready, keep its terminal open, and use `http://127.0.0.1:5173/`. Read any terminal error.
- **Port already in use:** Stop another application using port 8545 or 5173, or stop the previous project terminal. On Windows, `netstat -ano | findstr :8545` (or `:5173`) displays the owning PID. Identify the process in Task Manager before ending it. Do not blindly terminate unrelated processes.
- **Dependency installation errors:** Check internet access and Node/npm versions. Use Node LTS, reopen the terminal in the project folder, then retry `npm install`. If a corporate proxy blocks npm, configure network access with your administrator. The compiler download also requires internet on first use.
- **Nonce errors after restarting Hardhat:** MetaMask may remember transaction numbers from the old chain. Select the test account and Hardhat Local, then use MetaMask's **Clear activity tab data** / reset account option in its advanced settings (wording varies). This clears local activity, not the wallet's keys. Restart the node and reconnect if necessary.
- **Messages not appearing:** Confirm the transaction succeeded in MetaMask and the website and wallet use the same running chain. Clear search filters, check sorting and pagination, and refresh. A restarted chain begins empty. Check the terminal for errors.
- **Spam protection:** Wait for the countdown. The contract checks block time, so if a transaction still reverts near the boundary, wait another second and retry. A different wallet has its own cooldown.

## H. University presentation guide (5–10 minutes)

1. **Introduction (1 minute):** Say: “SeifNote is a guestbook whose public notes are stored in a smart contract on a local Ethereum blockchain. It uses simulated ETH, so the demo costs no real money.” Show the guestbook and explain the local node terminal.
2. **Connect and post (2 minutes):** Select account #0, click Connect wallet, write a note, click Post, and show the MetaMask confirmation. Explain that signing authorizes a transaction and the local chain mines it. Show the resulting card and success notice.
3. **Explore the record (1–2 minutes):** Open View note; point out the address, time, transaction hash and local block details. Copy the link and open it in another tab on the same machine. Explain that localhost links are not publicly accessible and disappear with the local chain. Return to the board, search by text and address, change sort order, and show My Posts. Explain pagination appears after six matching posts; prepare seven notes in advance with different test wallets if you want to demonstrate its buttons without waiting.
4. **Spam and validation (2 minutes):** Immediately after a new post, show the countdown. Switch to account #1 and publish immediately, showing the limit is per wallet; switch back. Explain the contract checks the 60-second rule, message size and whitespace even if someone bypasses the website. Show `contracts/Guestbook.sol` and run `npm test` in another terminal after installation to demonstrate the automated checks, including an attempted early post and a post after 60 seconds.
5. **Wrap up (1 minute):** Explain that the contract is on-chain, the interface is off-chain, and the local chain is temporary. Real public-network transactions cost real gas and public data is visible to everyone.

## I. Web3 concepts for beginners

- **Web3:** applications that can use shared blockchain networks and wallets. Here, the guestbook uses a wallet and contract rather than a normal login and database.
- **Blockchain:** an ordered history of blocks containing transactions. Hardhat keeps this project's chain in memory.
- **Ethereum:** a network and platform for programs called smart contracts. Hardhat simulates an Ethereum-compatible network locally.
- **Smart contract:** a program stored and executed on the chain. `Guestbook.sol` applies the posting rules and stores posts.
- **Wallet:** software that manages keys and signs transactions. MetaMask is the wallet in this project.
- **Wallet address:** a public identifier derived from a wallet's keys. Each post records its sender's address.
- **Transaction:** a signed request that changes blockchain state. Posting a note sends one; reading posts does not.
- **Transaction hash:** a unique identifier for a transaction. The details page obtains it from the post's event.
- **Gas fees:** payment for computation on Ethereum. Local Hardhat uses free simulated ETH; a public network charges real-value currency.
- **Solidity:** the language used for the guestbook smart contract.
- **Hardhat:** development software used here to compile, test and run a local blockchain.
- **MetaMask:** browser wallet used to connect an account and approve a post.
- **ethers.js:** JavaScript library that lets the website read the contract and request signed transactions.
- **Local blockchain:** a private chain on your computer. It is convenient and free, but this one loses its state when stopped.
- **Testnet:** a separate public network for testing with test currency. This project can optionally use Sepolia after a deliberate deployment.
- **Decentralization:** distributing control across independent participants. A public blockchain can be decentralized; a single local Hardhat node is not.
- **On-chain versus off-chain:** post content, sender, ID and timestamp are on the local chain; React code and styling live in files served by Vite. Transaction hashes are found in chain event logs. Anyone with access to the chain can read posted data.

## J. Possible professor questions and answers

1. **What is the project?** A guestbook storing notes in an Ethereum-compatible smart contract.
2. **Why a blockchain?** To demonstrate a shared, auditable transaction history without a conventional database.
3. **Is this a public blockchain?** Sepolia is public; Hardhat Local is a local simulation.
4. **Does it cost real money?** No, local ETH is simulated and Sepolia uses free test ETH.
5. **What language is the contract?** Solidity.
6. **What is stored?** An ID, sender address, message and block timestamp for each post.
7. **Where is the transaction hash stored?** It identifies the transaction containing the emitted PostCreated event; the website reads it from the event log.
8. **How does the website talk to the contract?** ethers.js makes RPC calls and uses MetaMask for signed transactions.
9. **What does MetaMask do?** Manages the selected wallet and asks the user to approve transactions.
10. **Does reading cost gas?** A normal read-only RPC call does not charge the user gas.
11. **Does posting cost gas?** Yes, simulated gas locally and free test ETH on Sepolia.
12. **Why confirm?** The wallet owner must authorize the state-changing transaction.
13. **What stops empty notes?** Both the interface and contract validate them.
14. **What is the length limit?** 200 UTF-8 bytes, so non-ASCII characters may use more than one unit.
15. **What prevents spam?** The contract requires 60 seconds between posts from the same address.
16. **Can two wallets post at once?** Yes; each address has its own cooldown.
17. **Can the cooldown stop all spam?** No; someone can create or use many addresses.
18. **What is a timestamp?** The block's time, stored in seconds since the Unix epoch.
19. **Can notes be edited or deleted?** No; this contract provides neither feature.
20. **What happens on restart?** The in-memory local chain and its notes are lost; the startup script redeploys locally. Sepolia posts remain on the testnet.
21. **Can anyone see the notes?** Anyone with access to the local chain can read local notes; Sepolia notes are public.
22. **What is the ABI?** A description of contract functions and events used by ethers.js.
23. **Is this decentralized?** The local node is controlled by one computer, so no.
24. **Can the link be shared publicly?** A hosted Sepolia link can be shared. A localhost link requires access to the same local site and chain.
25. **How is the contract tested?** Hardhat tests submit transactions, inspect stored records, check reverts, and advance local blockchain time.

## K. Project structure

- `contracts/Guestbook.sol` — contract, message validation, per-wallet cooldown and `PostCreated` event.
- `src/main.jsx` — React pages, wallet connection, contract reads and writes, filtering and transaction details.
- `src/style.css` — responsive visual styling.
- `src/contract.json` — generated deployment address, chain ID and ABI; recreated by deployment.
- `scripts/deploy.cjs` — deploys the contract and updates frontend configuration.
- `scripts/start.cjs` — starts node, deploys, then starts Vite.
- `test/Guestbook.cjs` — automated contract tests.
- `hardhat.config.cjs` — Solidity and local network settings.
- `vite.config.js`, `index.html` — frontend development server and entry page.
- `package.json` — pinned package versions and commands.

## L. Limitations

The chain is in memory and is erased when stopped; there is no persistent backup. Localhost post URLs are accessible only where the site and same chain can be reached, and old IDs may refer to different notes after a reset. There is no public explorer for this local chain, so the website shows local transaction information. Optional Sepolia deployment requires separate configuration and free test ETH; it is not deployed automatically. Ethereum mainnet would require real gas and security review and is not configured here. Notes are public and permanent for the life of the chain; do not post secrets. Per-wallet rate limiting does not prevent multiple-wallet spam. The 200-byte limit is stricter than 200 visual characters for Unicode. Loading the full history and scanning events is appropriate for a small classroom demo, not an unlimited production guestbook. The contract has not received a professional security audit.

## M. Optional Sepolia and public website guide

**Status:** The project is prepared for Sepolia and Netlify, but neither the contract nor the website has been deployed for you. The following steps require your deliberate action. Nothing in `npm start` deploys to Sepolia or Ethereum mainnet.

### 1. What changes on Sepolia?

Sepolia is an Ethereum public **testnet**. Its test ETH is not real money. The contract and its public messages remain on the network after you close Chrome, stop the project, or turn off your laptop, as long as Sepolia and the contract remain available. A hosted frontend reads through an internet RPC service and does not use your laptop's Hardhat node. Testnets can be retired or reset in future, and free RPCs or faucets can change, rate-limit requests or go offline. Do not put sensitive information in posts.

Your existing Hardhat mode continues to use chain ID **31337** and `http://127.0.0.1:8545`; its messages are separate from Sepolia. Stopping the Hardhat node still erases its chain and messages. Hardhat 2's standard `hardhat node` is in-memory; a persistent node or faithful chain snapshot would require a larger change. The source backup ZIP is **not** a blockchain-state backup and does not preserve messages or transaction hashes. For persistent demonstrations, use Sepolia after deployment. Do not expose your Hardhat RPC to the internet.

### 2. Prepare a separate wallet and free test ETH

1. Install MetaMask from its official website and use a **separate wallet used only for testnets**, ideally in a separate browser profile with its own MetaMask installation. Never use a personal wallet's recovery phrase in this project or tell it to anyone. Back up that new test wallet's recovery phrase privately using MetaMask's guidance; do not type it into this website, a terminal, chat, or a faucet.
2. Never use any Hardhat account or any private key printed by `npm start` on Sepolia or another public network. Those keys are publicly known. This project's Sepolia deployment script rejects the first 100 addresses derived from Hardhat's default development mnemonic, but you must still ensure your wallet is separate and private.
3. In MetaMask, enable **Show test networks** in network settings if necessary, then select **Sepolia**. If the website is on Sepolia and MetaMask is on another chain, use its **Switch to Sepolia** button and approve MetaMask's prompt. Sepolia's chain ID is **11155111** and its explorer is `https://sepolia.etherscan.io`. Wallet menu wording can change.
4. Obtain test ETH from a free faucet. For example, [Google Cloud's Sepolia faucet](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) may require a Google sign-in and imposes account/address rate limits. [Alchemy's Sepolia faucet](https://www.alchemy.com/faucets/ethereum-sepolia) currently advertises no Alchemy account but may require CAPTCHA, a minimum real-mainnet balance and prior mainnet activity, and limits claims. **Do not buy or transfer real ETH to satisfy a faucet.** Requirements, availability and amounts change; try another free option if your test wallet is not eligible. Copy only your test wallet's **public address** into a faucet, never a key or recovery phrase.
5. The website defaults to the public, keyless `https://ethereum-sepolia-rpc.publicnode.com` RPC. It is a third-party service that may impose limits, block browsers or become unavailable. A free alternative provider may require registration and a public endpoint. An RPC URL used in `VITE_` settings is visible to every site visitor: do not put credentials, secret API keys or a private provider URL there. Test availability in your browser after setup; it was not independently verified in this environment.

### 3. Deliberately deploy the contract to Sepolia

Do this only when you are ready to publish a **public testnet contract**. It uses free Sepolia test ETH, not mainnet ETH. It does not use MetaMask's transaction-confirmation window: Hardhat signs the deployment in your own terminal with the separate test-only account. Posting from the website still uses MetaMask confirmation. Never share that test wallet's private key with anyone; it must never control real funds.

1. Open the `WEB3` folder and open PowerShell there, as described in section B. Install dependencies with `npm install` if needed. Make sure the separate test wallet has Sepolia test ETH.
2. In MetaMask, select the **separate test-only account** and follow MetaMask's own account-details instructions to reveal its private key **privately on your computer**. Never reveal your personal wallet's key. The script needs this disposable test key locally; it must never be pasted into the website, this chat, a GitHub repository, Netlify, or a `VITE_` setting.
3. In that PowerShell window, run these commands. The first prompts without showing the typed key. Paste the separate test-only private key into the hidden prompt and press Enter. Do not put it directly in the command text or a file.

   ```powershell
   $seifSecureKey = Read-Host 'Separate Sepolia TEST wallet private key' -AsSecureString
   $seifKeyPtr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($seifSecureKey)
   $env:SEPOLIA_PRIVATE_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($seifKeyPtr)
   [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($seifKeyPtr)
   $env:SEPOLIA_RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com'
   npm run deploy:sepolia
   Remove-Item Env:SEPOLIA_PRIVATE_KEY
   $seifSecureKey = $null
   ```

   The test private key exists in the PowerShell process environment for the command, so use a trusted machine and close the terminal afterward. The script refuses non-Sepolia networks and known default Hardhat accounts. If deployment fails, the last two cleanup commands must still be run. Never run this command with a real-funds wallet.
4. If successful, the terminal shows a **contract address** and **deployment block**. The public metadata is saved in `sepolia-deployment.json`; the private key is not saved there. Open `https://sepolia.etherscan.io`, search for the displayed address, and check that it is on Sepolia. Save the address and block number; normal startup will not redeploy this contract. If deployment fails, do not assume it failed to broadcast: check the wallet's transaction activity and Sepolia explorer before attempting another deployment.
5. In the `WEB3` folder, copy `.env.example` to `.env.local`. In PowerShell:

   ```powershell
   Copy-Item .env.example .env.local
   notepad .env.local
   ```

   In Notepad, replace the blank values after `VITE_SEPOLIA_CONTRACT_ADDRESS=` and `VITE_SEPOLIA_DEPLOY_BLOCK=` with the **public** address and block from `sepolia-deployment.json`. Keep `VITE_SEPOLIA_RPC_URL` as the public URL or choose another public HTTPS RPC. Save and close Notepad. Example format only (replace with the actual values):

   ```text
   VITE_SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
   VITE_SEPOLIA_CONTRACT_ADDRESS=0xYourActualDeployedContractAddress
   VITE_SEPOLIA_DEPLOY_BLOCK=12345678
   ```

   `.env.local` is ignored by Git and contains **only public values**; never put a key, recovery phrase or private API token in it. Vite embeds `VITE_` values into downloadable website files. If Vite was already running under `npm start`, leave that terminal open to preserve its Hardhat chain. Open a second PowerShell in the project folder and run `npm run dev -- --port 5174`; the new Vite process picks up the configuration at `http://127.0.0.1:5174/`. If Vite was started separately, restart just that separate Vite process instead. Do not stop a local Hardhat node if you want to keep its messages.
6. From the project folder run `npm run dev` to start **just the website**, without Hardhat, and open `http://127.0.0.1:5173/`. Leave that terminal open. Select **Sepolia** in the site's network menu. If your one-command local startup is already running, use the second website process on port 5174 described in step 5, keeping the first terminal open. Connect the separate Sepolia wallet and click the switch button if prompted. Type a message, click **Post your note**, and approve it in MetaMask. It can take longer than a local transaction. Wait for a receipt and card before posting again.

### 4. Publish the frontend using Netlify (no GitHub required)

Publishing makes the website publicly accessible. Do this only when you explicitly decide to publish. A Netlify account is recommended to manage updates; a GitHub account is **not required** for the manual upload below. The browser must have internet access to the chosen public Sepolia RPC.

1. Confirm the public address and deployment block are in `.env.local` as explained above. In PowerShell opened in the `WEB3` folder, build the site:

   ```powershell
   npm run build
   ```

   This creates a `dist` folder. The public `VITE_` values are embedded at **build time**; changing Netlify environment variables later does not change an already built folder. The `dist/_redirects` file lets visitors refresh a post URL without a 404. Never upload `.env.local`, your backup ZIP, `node_modules`, private keys or the full project folder for this manual method.
2. Create a free account at [Netlify](https://www.netlify.com/) and sign in. Open [Netlify Drop](https://app.netlify.com/drop), then drag the **`dist` folder** from File Explorer to the drop area. Alternatively, on the Projects page choose **Add new project → Deploy manually** and upload `dist`.
3. Netlify provides a `https://…netlify.app` URL. If the project is private by default, change its visibility to public in Netlify's project settings before sharing. Open the URL in another browser/device without MetaMask and check that the Sepolia posts load. Copy a Sepolia note link and refresh it directly. This needs the same deployed contract address and block in the build. If it fails, inspect the browser's error and check the public RPC, address and deployment block.
4. To update later, change the project, run `npm run build` again in the project folder, then open the site's **Deploys** page in Netlify and drag the updated `dist` folder to the deploy drop area. Manual uploads are not automatically rebuilt on Netlify.
5. Optional Git-based hosting: push source to a new GitHub repository, connect it in Netlify with **Add new project → Import an existing project**, select build command `npm run build` and publish directory `dist`; in **Project configuration → Environment variables**, add the three public `VITE_` values and trigger a new build. Never add `SEPOLIA_PRIVATE_KEY` to Netlify, a repository, a frontend variable, or an uploaded file. Check `.gitignore` before committing. `.env.local`, generated local config and the backup ZIP are ignored.

Netlify's current credit-based Free plan advertises 300 monthly credits and a hard limit; production deploys, bandwidth and requests consume credits. Projects can pause when credits run out. Limits and plan terms can change; review [Netlify's plan details](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) before publishing. No paid plan is required for this setup.

### 5. Public sharing and persistence

Select Sepolia, post a message and wait for confirmation. Open **View note**, then **Copy post link**. The URL contains the network, contract address and post ID; on a publicly hosted HTTPS site you can send it to your professor. On another device or a private browsing window, open the URL directly: reading needs no wallet. Use **View on Etherscan** on the post page for the public transaction; **Copy transaction hash** copies its hash. The local mode shows local transaction information and never makes an Etherscan link. A Sepolia post viewed at `localhost` has a public blockchain record but its website URL is still local, so it is not shareable to another device until the site is hosted.

Changing the site's configured Sepolia contract after creating links means old links refer to a different contract. The site will flag that mismatch rather than silently show a different message. To keep old links working, retain the original contract address and deployment block in the hosted configuration. A new contract is a separate empty guestbook; no old messages or original transaction hashes are copied. Users must rebuild and redeploy the website if changing public environment values.

### 6. Additional troubleshooting

- **Wrong network / mismatch:** The site selector chooses which guestbook to read; MetaMask's selected network controls where it signs. Select the desired site network and use the switch button if they differ. The project compares block hashes at a common height and retries; different chains sharing an ID are not automatically trusted. Public RPC lag, rate limits or cache can still temporarily prevent verification. Wait and retry; check the RPC URL. Do not restart a local chain just to clear a warning.
- **RPC unavailable / messages absent:** Verify public endpoint connectivity in your own browser, the exact address and the deployment block. A public RPC may limit `eth_getLogs` or block ranges; this implementation requests 1,000-block ranges and scans from the configured deployment block, so very old or heavily used contracts may be slow or hit limits. A compatible RPC is required. Check filters and page number. A deployed but wrong address may contain unrelated code.
- **Transaction shown failed / nonce too high:** Check the guestbook, receipt and MetaMask activity before retrying; the transaction could already have been broadcast. Do not sign a duplicate. See section G for a local nonce workaround. The website requests the chain's nonce, but MetaMask can override it. Pending transactions from the same wallet can block another post. If the chain was restarted, MetaMask may retain stale activity; clearing MetaMask activity affects the selected network, and does not restore erased chain data.
- **Insufficient ETH:** A Hardhat imported test account receives simulated funds on the local chain. A different, private Sepolia-only account needs free Sepolia ETH from a faucet. Network balances are separate. Do not buy real ETH.
- **Contract missing:** For local, confirm the node is running and local configuration exists; running `npm run deploy` while it runs creates a **new** empty local contract. For Sepolia, verify address, deployment block, RPC and chain ID, then restart Vite or rebuild and redeploy `dist` after editing public environment values. Do not deploy a new public contract merely to reconnect.
- **Public site / link fails:** Ensure `dist/index.html` and `dist/_redirects` were uploaded, rebuild with the correct environment, verify site visibility and free-plan limits, and try the URL on another device. A localhost URL is not public. Etherscan links only appear for valid Sepolia transaction hashes.
- **Node warning / installation:** Hardhat 2 warns on Node 25; use a supported Node.js LTS version such as 22, reopen PowerShell and run `npm install`. The compiler and package installation require internet on first use.

### 7. Updated 5–10 minute presentation

1. Say: “SeifNote is a guestbook written with Solidity, React, ethers.js and MetaMask. It has a local mode and an optional public Ethereum testnet mode.” Show the network selector.
2. Choose Hardhat Local; explain its simulated currency and temporary in-memory chain. Connect an imported Hardhat-only test wallet, post and confirm. Show the note, My Posts, search by text and address, newest/oldest sorting and pagination if you have enough posts.
3. Show the one-minute cooldown. Switch to a second Hardhat test wallet and post immediately; explain the contract enforces separate per-address timers and rejects empty or oversized messages. Show `contracts/Guestbook.sol` and the automated tests.
4. If you have completed Sepolia deployment, switch the website and a **separate Sepolia-only wallet** to Sepolia. Explain test ETH and approve a new message. Open its detail page, show the transaction hash, contract address and block, and click **View on Etherscan**. Explain that a transaction is signed by the wallet and executed by the contract.
5. On the hosted site copy the Sepolia post link and open it in a private window or on your professor's device without a wallet. Explain that the website is hosted separately from the chain and can be read while your laptop is off. Closing your browser does not remove a Sepolia post, but stopping the local node erases local posts. Finish by explaining that Sepolia is a testnet and may eventually be retired.

### 8. Additional professor questions

1. **What is a public blockchain?** A network many participants can read and independently operate; Sepolia is a public test network.
2. **What is a testnet?** A network for testing blockchain applications with test currency.
3. **What is Sepolia?** Ethereum's public application-development testnet.
4. **What is Etherscan?** A website for inspecting public-chain transactions and contracts; Sepolia has its own explorer.
5. **What hosts the website?** Netlify can serve the built React files; it does not store contract messages.
6. **What persists when my laptop is off?** Sepolia's contract state remains on the network and the hosted site remains available while its services run.
7. **What is an RPC provider?** A service that answers blockchain requests for the website or wallet.
8. **What is a nonce?** A per-account transaction sequence number; an incorrect number can prevent acceptance.
9. **Why different wallets for Hardhat and Sepolia?** Default Hardhat private keys are public, so anyone can control those addresses on public networks.
10. **What is deployment?** A transaction that creates the contract and gives it an address.
11. **Why are local and public posts different?** They are stored in separate contract instances on different chains.
12. **Is the whole app decentralized?** No. The public chain has independent operators, but the frontend host and RPC service are centralized services.
13. **Why include the contract address in links?** Two contract deployments can both have a post numbered zero; the address prevents confusing them.
14. **Can Sepolia last forever?** No guarantee: testnets may be reset or retired.

### 9. Quick command cheat sheet

Open PowerShell in the `WEB3` project folder first:

```powershell
npm install             # Install the pinned dependencies
npm start               # New local node + local deployment + website; keep open
npm test                # Contract and transaction tests
npm run test:network    # Network, link and filtering tests
npm run build           # Build the public frontend in dist
npm run dev             # Website only; reads configured Sepolia without Hardhat
npm run deploy:sepolia  # Deliberate Sepolia deployment; set private test key first
```

For `npm run deploy:sepolia`, follow the complete secret-handling instructions in section M.3 rather than pasting a private key into a command. After updating the site, build again and upload the new `dist` folder to your Netlify project's Deploys page. `npm start` must not be run again while an existing local node is in use; stopping or restarting that node erases its local messages.
