import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers';
import abi from './guestbook-abi.json';
import { HARDHAT_NETWORK, SEPOLIA_NETWORK, switchWalletNetwork } from './network.mjs';
import { LOCAL_ID, SEPOLIA_ID, NETWORK_PREFERENCE_KEY, initialNetwork, networkForPath, postPath, explorerTransaction, sepoliaConfig, withRpcFallback } from './chains.mjs';
import { sendLocalPost } from './transaction.mjs';
import { postsForWallet, filterPosts, paginate } from './posts.mjs';
import './style.css';

const PAGE_SIZE = 6;
const short = address => `${address.slice(0, 6)}…${address.slice(-4)}`;
const date = seconds => new Date(Number(seconds) * 1000).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const formatError = error => error?.reason || error?.shortMessage || error?.message || 'Something went wrong.';
const bytes = text => new TextEncoder().encode(text).length;
const valid = text => text.replace(/[\u0000-\u0020\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]/gu, '').length > 0;
const defaultMode = () => ['localhost', '127.0.0.1', '::1'].includes(location.hostname) ? 'local' : 'sepolia';

function App() {
  const location = useLocation(); const navigate = useNavigate();
  const [mode, setMode] = useState(() => initialNetwork(location.pathname, localStorage.getItem(NETWORK_PREFERENCE_KEY), defaultMode()));
  const [theme, setTheme] = useState(() => localStorage.getItem('seifnote-theme') === 'dark' ? 'dark' : 'light');
  const [localConfig, setLocalConfig] = useState(null);
  const [account, setAccount] = useState(''); const [chain, setChain] = useState(null);
  const [posts, setPosts] = useState([]); const [loading, setLoading] = useState(true);
  const [error, setError] = useState(''); const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false); const [switching, setSwitching] = useState(false);
  const [now, setNow] = useState(Date.now()); const submitting = useRef(false); const requestId = useRef(0);
  const walletEventVersion = useRef(0);
  const [localDisconnected, setLocalDisconnected] = useState(sessionStorage.getItem('disconnected') === 'yes');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('seifnote-theme', theme); }, [theme]);
  useEffect(() => { const pathMode = networkForPath(location.pathname, null); if (pathMode) setMode(pathMode); }, [location.pathname]);
  useEffect(() => {
    let active = true;
    async function read() {
      try { const response = await fetch('/local-contract.json', { cache: 'no-store' }); if (!response.ok) throw Error(); const data = await response.json(); if (active) setLocalConfig(data.chainId === LOCAL_ID && data.address ? { address: data.address, chainId: LOCAL_ID, rpc: HARDHAT_NETWORK.rpcUrls[0], deploymentBlock: 0 } : null); }
      catch { if (active) setLocalConfig(null); }
    }
    read(); const timer = setInterval(read, 15000); return () => { active = false; clearInterval(timer); };
  }, []);
  const publicConfig = useMemo(() => sepoliaConfig(import.meta.env), []);
  const config = mode === 'local' ? localConfig : publicConfig;
  const setupError = mode === 'local' && !config ? 'Local contract is not configured. Start the local project with npm start.' : config?.error;
  const provider = useMemo(() => config && !config.error ? new JsonRpcProvider(config.rpc, config.chainId, { staticNetwork: true, cacheTimeout: -1, batchMaxCount: 1 }) : null, [config?.rpc, config?.chainId]);
  const fallbackProvider = useMemo(() => mode === 'sepolia' && config?.fallbackRpc ? new JsonRpcProvider(config.fallbackRpc, config.chainId, { staticNetwork: true, cacheTimeout: -1, batchMaxCount: 1 }) : null, [mode, config?.fallbackRpc, config?.chainId]);
  const contract = useMemo(() => provider && config?.address ? new Contract(config.address, abi, provider) : null, [provider, config?.address]);
  const fallbackContract = useMemo(() => fallbackProvider && config?.address ? new Contract(config.address, abi, fallbackProvider) : null, [fallbackProvider, config?.address]);
  const refresh = useCallback(async () => {
    const current = ++requestId.current;
    if (!contract || !provider) { setPosts([]); setLoading(false); return; }
    try {
      const chainNumber = Number(await provider.send('eth_chainId', []));
      if (chainNumber !== config.chainId) throw Error('The RPC reports the wrong network. Check the RPC URL.');
      if ((await provider.getCode(config.address)) === '0x') throw Error('No contract was found at the configured address on this network.');
      const items = await contract.getPosts();
      const end = Number(BigInt(await provider.send('eth_blockNumber', [])));
      const hashes = new Map();
      // Public RPCs commonly limit the range of eth_getLogs requests.
      for (let from = config.deploymentBlock; from <= end; from += 1000) {
        const to = Math.min(from + 999, end);
        const events = fallbackContract
          ? await withRpcFallback(() => contract.queryFilter(contract.filters.PostCreated(), from, to), () => fallbackContract.queryFilter(fallbackContract.filters.PostCreated(), from, to))
          : await contract.queryFilter(contract.filters.PostCreated(), from, to);
        for (const event of events) hashes.set(event.args.id.toString(), event.transactionHash);
      }
      if (current !== requestId.current) return;
      setPosts(items.map(p => ({ id: Number(p.id), sender: p.sender, message: p.message, timestamp: Number(p.timestamp), hash: hashes.get(p.id.toString()) || '' })));
      setError(''); setLoading(false);
    } catch (e) { if (current === requestId.current) { setError(`Cannot load ${mode === 'local' ? 'Hardhat Local' : 'Sepolia'}: ${formatError(e)}`); setLoading(false); } }
  }, [contract, fallbackContract, provider, config?.address, config?.chainId, config?.deploymentBlock, mode]);
  useEffect(() => { let cancelled = false; let timer; setPosts([]); setLoading(true); setError(''); async function poll() { await refresh(); if (!cancelled) timer = setTimeout(poll, mode === 'local' ? 8000 : 30000); } poll(); return () => { cancelled = true; ++requestId.current; clearTimeout(timer); }; }, [refresh, mode]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => {
    if (!window.ethereum) return;
    const accountsChanged = accounts => { walletEventVersion.current++; if (!localDisconnected) setAccount(accounts[0] || ''); };
    const chainChanged = value => { walletEventVersion.current++; setChain(Number(value)); };
    window.ethereum.on('accountsChanged', accountsChanged); window.ethereum.on('chainChanged', chainChanged);
    const version = walletEventVersion.current;
    window.ethereum.request({ method: 'eth_chainId' }).then(value => { if (version === walletEventVersion.current) setChain(Number(value)); }).catch(() => {});
    if (!localDisconnected) window.ethereum.request({ method: 'eth_accounts' }).then(accounts => { if (version === walletEventVersion.current && !localDisconnected) setAccount(accounts[0] || ''); }).catch(() => {});
    return () => { window.ethereum.removeListener('accountsChanged', accountsChanged); window.ethereum.removeListener('chainChanged', chainChanged); };
  }, [localDisconnected]);
  async function connect() {
    try {
      if (!window.ethereum) throw Error('MetaMask was not found. Install it and refresh this page.');
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      setAccount(accounts[0] || ''); setChain(Number(await window.ethereum.request({ method: 'eth_chainId' })));
      sessionStorage.removeItem('disconnected'); setLocalDisconnected(false); setSuccess('Wallet connected.'); setError('');
    } catch (e) { setError(formatError(e)); }
  }
  const expectedChain = mode === 'local' ? LOCAL_ID : SEPOLIA_ID;
  const modeName = mode === 'local' ? 'Hardhat Local' : 'Sepolia';
  async function switchNetwork() {
    setSwitching(true); setError('');
    try { const selected = await switchWalletNetwork(window.ethereum, mode === 'local' ? HARDHAT_NETWORK : SEPOLIA_NETWORK); setChain(selected); setSuccess(`MetaMask switched to ${modeName}.`); }
    catch (e) { setSuccess(''); setError(e.code === 4001 ? 'The network request was cancelled. Try again when ready.' : e.code === -32002 ? 'A MetaMask request is already open. Open MetaMask and respond to it.' : `Could not switch networks: ${formatError(e)}`); }
    finally { setSwitching(false); }
  }
  function selectMode(next) { if (busy) return; localStorage.setItem(NETWORK_PREFERENCE_KEY, next); setMode(next); setPosts([]); setLoading(true); setError(''); setSuccess(''); if (location.pathname.startsWith('/post/')) navigate('/'); }
  function disconnect() { setAccount(''); setLocalDisconnected(true); sessionStorage.setItem('disconnected', 'yes'); setSuccess('Wallet disconnected from this page. You can also revoke access in MetaMask.'); }
  const last = posts.filter(p => p.sender.toLowerCase() === account.toLowerCase()).reduce((n, p) => Math.max(n, p.timestamp), 0);
  const cooldown = Math.max(0, Math.ceil(last + 60 - now / 1000));
  async function submit(message) {
    if (submitting.current) return false;
    setError(''); setSuccess('');
    if (!account) { setError('Connect your wallet before posting.'); return false; }
    if (chain !== expectedChain) { setError(`Switch MetaMask to ${modeName} before posting.`); return false; }
    if (!contract || !provider) { setError(setupError || 'The contract is not available.'); return false; }
    if (!valid(message) || bytes(message) > 200) { setError('Enter a message of 1–200 UTF-8 bytes that is not only whitespace.'); return false; }
    if (cooldown) { setError(`Please wait ${cooldown} seconds before posting again.`); return false; }
    submitting.current = true; let transactionHash = ''; let sendAttempted = false;
    try {
      setBusy(true);
      const signer = await new BrowserProvider(window.ethereum).getSigner(account);
      const tx = await sendLocalPost({ wallet: window.ethereum, rpc: provider, signer, contract: new Contract(config.address, abi, signer), account, chainId: expectedChain, message, onNonce: nonce => { if (mode === 'local') setSuccess(`The local blockchain expects nonce ${nonce}. If MetaMask shows a different nonce, use its Custom nonce field before confirming.`); }, onSend: () => { sendAttempted = true; } });
      transactionHash = tx.hash; setSuccess('Transaction submitted. Waiting for confirmation…');
      const receipt = await provider.waitForTransaction(tx.hash, 1, mode === 'local' ? 60000 : 180000);
      if (!receipt || receipt.status !== 1) throw new Error('The blockchain reports that this transaction failed.');
      setSuccess('Your note is on the blockchain!'); await refresh(); return true;
    } catch (e) {
      if (transactionHash) {
        try { const receipt = await provider.getTransactionReceipt(transactionHash); if (receipt?.status === 1) { setSuccess('Your note is on the blockchain!'); await refresh(); return true; } if (!receipt) { setSuccess(''); setError(`Transaction ${transactionHash} was submitted, but its result is not yet known. Check the guestbook and MetaMask activity before trying again.`); await refresh(); return false; } }
        catch { setSuccess(''); setError(`Transaction ${transactionHash} was submitted, but its result could not be checked. Check the guestbook and MetaMask activity before trying again.`); return false; }
      }
      const detail = e?.info?.error?.message || e?.error?.message || formatError(e);
      if (sendAttempted && !transactionHash && e.code !== 4001 && e.code !== 'ACTION_REJECTED') { setSuccess(''); setError(`MetaMask reported an error: ${detail}. The transaction may have been submitted; check the guestbook and wallet activity before retrying.`); await refresh(); return false; }
      setError(detail); setSuccess(''); return false;
    } finally { submitting.current = false; setBusy(false); }
  }
  const shared = { account, chain, posts, connect, submit, cooldown, busy, provider, mode, modeName, config, loading };
  return <><header><div className="nav wrap"><Link className="brand" to="/">✳ SeifNote<span className="brand-dot">.</span></Link><nav><NavLink end to="/">Guestbook</NavLink><NavLink to="/my-posts">My posts</NavLink></nav><label className="network-select">Network <select aria-label="Guestbook network" value={mode} disabled={busy} onChange={e => selectMode(e.target.value)}><option value="local">Hardhat Local</option><option value="sepolia">Sepolia</option></select></label><button className="theme-toggle" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-pressed={theme === 'dark'}>{theme === 'dark' ? '☀ Light mode' : '☾ Dark mode'}</button><div className="wallet">{account ? <><span className="connected"><i/> {short(account)}</span><button className="outline small" onClick={disconnect}>Disconnect</button></> : <button className="dark small" onClick={connect}>Connect wallet ↗</button>}</div></div></header>
    <main className="wrap"><div className="network-indicator">Viewing: <strong>{modeName}</strong> {mode === 'local' ? '· Local, temporary messages' : '· Public testnet messages'}</div>{chain !== null && account && chain !== expectedChain && <div className="notice warning network-warning"><span>MetaMask is on a different network. To post here, switch to {modeName}.</span><button className="dark small" disabled={switching} onClick={switchNetwork}>{switching ? 'Check MetaMask…' : `Switch to ${modeName}`}</button></div>}{setupError && <div className="notice warning" role="status">{setupError}</div>}{error && <div className="notice error" role="alert">{error}<button onClick={() => setError('')}>×</button></div>}{success && <div className="notice success" role="status">{success}<button onClick={() => setSuccess('')}>×</button></div>}
    <Routes><Route path="/" element={<Home {...shared}/>} /><Route path="/my-posts" element={<MyPosts {...shared}/>} /><Route path="/post/:network/:address/:id" element={<Details {...shared}/>} /><Route path="/post/:network/:id" element={<Details {...shared}/>} /><Route path="/post/:id" element={<Details {...shared}/>} /><Route path="*" element={<div className="empty">Page not found. <Link to="/">Go home</Link></div>}/></Routes></main><footer className="wrap"><span>SeifNote<span className="brand-dot">.</span></span><span>BLOCKCHAIN GUESTBOOK</span><span>{modeName.toUpperCase()}</span></footer></>;
}
function Home(props) { return <><section className="hero"><div><div className="eyebrow">THE BLOCKCHAIN GUESTBOOK</div><h1>Welcome to SeifNote.</h1><p>Leave a message on {props.modeName}, or browse notes from other visitors.</p></div></section><div className="content-grid"><Composer {...props}/><div><div className="section-heading"><div><div className="eyebrow muted">GUESTBOOK · {props.modeName}</div><h2>All notes</h2></div><span className="count">{props.posts.length} {props.posts.length === 1 ? 'NOTE' : 'NOTES'}</span></div>{props.loading ? <div className="empty">Loading messages…</div> : <PostList posts={props.posts} mode={props.mode} address={props.config?.address}/>}</div></div></>; }
function Composer({ account, connect, submit, cooldown, busy, modeName }) {
  const [message, setMessage] = useState(''); const length = bytes(message);
  async function send(e) { e.preventDefault(); if (await submit(message)) setMessage(''); }
  return <aside className="compose"><div className="eyebrow muted">WRITE A NOTE</div><h2>New message<span className="brand-dot">.</span></h2><p>Your message will be visible to everyone.</p><form onSubmit={send}><label htmlFor="message">YOUR MESSAGE</label><textarea id="message" value={message} onChange={e => setMessage(e.target.value)} placeholder="Write a little something..."/><div className={'counter ' + (length > 200 ? 'over' : '')}>{length} / 200 bytes</div>{account ? <button className="dark submit" disabled={busy || cooldown > 0 || !valid(message) || length > 200}>{busy ? 'Waiting for transaction…' : cooldown ? `Available in ${cooldown}s` : 'Post your note ↗'}</button> : <button type="button" className="dark submit" onClick={connect}>Connect wallet to post ↗</button>}</form><div className="compose-note"><p>Notes are public on {modeName}. Do not post private information.</p></div></aside>;
}
function PostList({ posts, mode, address }) {
  const [query, setQuery] = useState(''); const [sort, setSort] = useState('newest'); const [page, setPage] = useState(1);
  const filtered = filterPosts(posts, query, sort);
  const { pages, current, items } = paginate(filtered, page, PAGE_SIZE);
  return <><div className="controls"><label className="search"><span>⌕</span><input aria-label="Search messages or addresses" placeholder="Search notes or wallet address" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></label><select aria-label="Sort posts" value={sort} onChange={e => {setSort(e.target.value); setPage(1);}}><option value="newest">Newest first ↓</option><option value="oldest">Oldest first ↑</option></select></div><div className="cards">{items.map(p => <PostCard key={p.id} post={p} mode={mode} address={address}/>)}{filtered.length === 0 && <div className="empty">No notes found. Try a different search or be the first to leave one.</div>}</div>{pages > 1 && <div className="pagination"><button disabled={current === 1} onClick={() => setPage(current-1)}>← Previous</button><span>PAGE {current} OF {pages}</span><button disabled={current === pages} onClick={() => setPage(current+1)}>Next →</button></div>}</>;
}
function PostCard({ post, mode, address }) { return <article className="post-card"><div className="post-top"><div className="identity"><span className="avatar">✳</span><div><b>{short(post.sender)}</b><small>WALLET ADDRESS</small></div></div><span className="post-number">#{String(post.id + 1).padStart(3,'0')}</span></div><p className="message">{post.message}</p><div className="post-bottom"><span>{date(post.timestamp)}</span><Link to={postPath(mode, post.id, address)}>View note ↗</Link></div></article>; }
function MyPosts({ account, posts, connect, mode, loading, config }) { return <section className="inner"><Link className="back" to="/">← Back to guestbook</Link><div className="eyebrow muted">YOUR GUESTBOOK</div><h1>My <em>notes.</em></h1><p className="intro">Messages posted from your connected wallet.</p>{account ? loading ? <div className="empty">Loading messages…</div> : <PostList posts={postsForWallet(posts, account)} mode={mode} address={config?.address}/> : <div className="empty">Connect your wallet to see your notes.<br/><button className="dark small space" onClick={connect}>Connect wallet ↗</button></div>}</section>; }
function Details({ posts, provider, mode, modeName, config, loading }) {
  const { id, network, address: linkAddress } = useParams(); const validNetwork = !network || network === 'local' || network === 'sepolia';
  const postMode = network || 'local'; const ready = validNetwork && postMode === mode;
  const addressMismatch = !!linkAddress && !!config?.address && linkAddress.toLowerCase() !== config.address.toLowerCase();
  const post = ready && !addressMismatch && /^\d+$/.test(id) ? posts.find(p => String(p.id) === id) : null;
  const [copied, setCopied] = useState(''); const [tx, setTx] = useState(null);
  useEffect(() => { let active = true; setTx(null); if (post?.hash && provider) provider.getTransaction(post.hash).then(value => { if (active) setTx(value); }).catch(() => {}); return () => { active = false; }; }, [post?.hash, provider]);
  async function copy(value, label) { try { await navigator.clipboard.writeText(value); setCopied(`${label} copied!`); } catch { setCopied(`Could not copy automatically. Please copy the ${label.toLowerCase()} manually.`); } }
  const explorer = post && explorerTransaction(mode, post.hash);
  const shareable = mode === 'sepolia' && !['localhost', '127.0.0.1', '::1'].includes(window.location.hostname) && window.location.protocol === 'https:';
  return <section className="inner detail"><Link className="back" to="/">← Back to guestbook</Link><div className="eyebrow muted">{modeName.toUpperCase()} · NOTE DETAILS</div><h1>Note <em>details.</em></h1>{loading || !ready && validNetwork ? <div className="empty">Loading note…</div> : !post ? <div className="empty">{addressMismatch ? 'This link belongs to a different contract deployment. Configure the site for that contract to view it.' : 'This note was not found on this network. Check the link and deployment settings.'}</div> : <><PostCard post={post} mode={mode} address={config?.address}/><div className="details-box"><div><span>FULL WALLET ADDRESS</span><code>{post.sender}</code></div><div><span>TIMESTAMP</span><p>{date(post.timestamp)}</p></div><div><span>CONTRACT ADDRESS</span><code>{config?.address}</code></div><div><span>TRANSACTION HASH</span><code>{post.hash || 'Unavailable from the RPC provider'}</code>{post.hash && <button className="outline small space" onClick={() => copy(post.hash, 'Transaction hash')}>Copy transaction hash</button>}</div><div><span>{mode === 'local' ? 'LOCAL TRANSACTION DETAILS' : 'SEPOLIA TRANSACTION DETAILS'}</span><p>{tx ? `Block ${tx.blockNumber} · From ${tx.from} · To ${tx.to}` : post.hash ? 'Loading transaction details…' : 'Transaction details are unavailable.'}</p></div></div><button className="dark small space" onClick={() => copy(`${window.location.origin}${postPath(mode, post.id, config?.address)}`, 'Post link')}>Copy post link ↗</button> {explorer && <a className="outline small explorer-link" href={explorer} target="_blank" rel="noopener noreferrer">View on Etherscan ↗</a>}<span className="copied" role="status">{copied}</span><p className="hint">{mode === 'local' ? 'Local links work only where this local website and blockchain are accessible. Restarting the chain erases its notes.' : shareable ? 'This public link can be shared while this website is hosted and this Sepolia contract remains configured.' : 'This Sepolia post is public, but this website URL is local. Deploy the site to share its link with others.'}</p></>}</section>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
