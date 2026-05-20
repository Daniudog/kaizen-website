/* ═══════════════════════════════════════════════════════════
   KZN LABS — script.js
   Terminal / Hacker Interface
   Modules: Matrix, Boot Loader, Access Screen, Terminal Engine
═══════════════════════════════════════════════════════════ */

'use strict';

/* ─── UTILS ──────────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randChoice = arr => arr[Math.floor(Math.random() * arr.length)];

/* ═══════════════════════════════════════════════════════════
   1. MATRIX RAIN CANVAS
═══════════════════════════════════════════════════════════ */
const Matrix = (() => {
  const canvas = $('matrix-canvas');
  const ctx = canvas.getContext('2d');
  let cols, drops, animId;

  /* Characters: binary + hex + katakana-style */
  const CHARS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0110100110ABCDEFabcdef';

  function setup() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
    const fontSize = 13;
    cols = Math.floor(canvas.width / fontSize);
    drops = Array(cols).fill(1).map(() => rand(-50, 0));
    ctx.font = `${fontSize}px "Courier New", monospace`;
  }

  function draw() {
    /* Fade out trail */
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < cols; i++) {
      const char = CHARS[Math.floor(Math.random() * CHARS.length)];
      const x = i * 13;
      const y = drops[i] * 13;

      /* Leading char brighter */
      ctx.fillStyle = drops[i] > 1 ? '#00ff41' : '#aaffaa';
      if (drops[i] > 2) ctx.fillStyle = '#007a1f';

      ctx.fillText(char, x, y);

      if (y > canvas.height && Math.random() > 0.975) {
        drops[i] = 0;
      }
      drops[i]++;
    }
  }

  function start() {
    setup();
    canvas.classList.add('visible');
    animId = setInterval(draw, 45);
  }

  function stop() {
    clearInterval(animId);
  }

  window.addEventListener('resize', () => {
    setup();
  });

  return { start, stop };
})();

/* ═══════════════════════════════════════════════════════════
   2. BINARY BACKGROUND (boot screen)
═══════════════════════════════════════════════════════════ */
function fillBinaryBg() {
  const el = $('binary-bg');
  if (!el) return;
  let str = '';
  for (let i = 0; i < 3000; i++) {
    str += Math.random() > 0.5 ? '1' : '0';
    if (i % 80 === 0) str += '\n';
  }
  el.textContent = str;

  /* Randomly mutate bits */
  setInterval(() => {
    const idx = rand(0, el.textContent.length - 1);
    const arr = el.textContent.split('');
    arr[idx] = arr[idx] === '1' ? '0' : '1';
    el.textContent = arr.join('');
  }, 60);
}

/* ═══════════════════════════════════════════════════════════
   3. CLOCK
═══════════════════════════════════════════════════════════ */
function startClocks() {
  function updateClocks() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    const t = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} UTC`;
    const sysEl = $('sys-time');
    const termEl = $('term-time');
    if (sysEl) sysEl.textContent = t;
    if (termEl) termEl.textContent = t;
  }
  updateClocks();
  setInterval(updateClocks, 1000);
}

/* ═══════════════════════════════════════════════════════════
   4. BOOT LOADER
═══════════════════════════════════════════════════════════ */
const Boot = (() => {

  /* All boot log messages */
  const LOG_MESSAGES = [
    { text: 'BIOS v2.4.1 initialized', type: 'ok' },
    { text: 'Allocating memory blocks...', type: 'info' },
    { text: 'Loading cryptographic modules', type: 'info' },
    { text: 'SHA-256 engine: ONLINE', type: 'ok' },
    { text: 'keccak256 hash function: READY', type: 'ok' },
    { text: 'Establishing P2P mesh network...', type: 'info' },
    { text: 'Peer discovery: 247 nodes found', type: 'ok' },
    { text: 'Connecting to Ethereum mainnet...', type: 'info' },
    { text: 'Syncing block headers (21,874,332)...', type: 'info' },
    { text: 'Validating chain integrity...', type: 'info' },
    { text: 'Chain integrity: VERIFIED', type: 'ok' },
    { text: 'Decrypting keystore...', type: 'info' },
    { text: 'Loading EVM bytecode interpreter', type: 'info' },
    { text: 'Solidity compiler: v0.8.24', type: 'ok' },
    { text: 'Foundry toolchain: LOADED', type: 'ok' },
    { text: 'Slither analyzer: ARMED', type: 'ok' },
    { text: 'WARNING: Elevated gas prices detected', type: 'warn' },
    { text: 'Activating MEV protection layer...', type: 'info' },
    { text: 'Flashbots relay: CONNECTED', type: 'ok' },
    { text: 'Loading ZK proof system...', type: 'info' },
    { text: 'Groth16 prover: INITIALIZED', type: 'ok' },
    { text: 'Cross-chain bridge: 14 networks detected', type: 'ok' },
    { text: 'Scanning for vulnerabilities...', type: 'info' },
    { text: 'Security scan complete: 0 critical issues', type: 'ok' },
    { text: 'Deploying decentralized infrastructure...', type: 'info' },
    { text: 'All systems nominal. Launching KZN Labs...', type: 'ok' },
  ];

  /* Task labels shown above bar at different % milestones */
  const TASKS = [
    [0,   'MEMORY ALLOCATION'],
    [15,  'CRYPTOGRAPHIC MODULES'],
    [30,  'P2P NETWORK INIT'],
    [45,  'BLOCKCHAIN SYNC'],
    [60,  'EVM INITIALIZATION'],
    [72,  'SECURITY SCAN'],
    [85,  'ZK PROOF SYSTEM'],
    [95,  'FINAL VERIFICATION'],
    [100, 'COMPLETE'],
  ];

  const TOTAL_BLOCKS = 52;
  let skipped = false;
  let currentPct = 0;

  function addLogLine(text, type = 'info') {
    const log = $('boot-log');
    if (!log) return;

    /* Keep max ~10 lines visible */
    while (log.children.length >= 10) log.removeChild(log.firstChild);

    const line = document.createElement('div');
    line.className = 'log-line';

    const prefix = document.createElement('span');
    prefix.className = 'log-prefix';
    prefix.textContent = '>';

    const msg = document.createElement('span');
    msg.className = `log-${type}`;

    /* Prefix markers per type */
    const markers = { ok: '[  OK  ] ', warn: '[ WARN ] ', err: '[ ERR  ] ', info: '[  >>  ] ' };
    msg.textContent = (markers[type] || '') + text;

    line.appendChild(prefix);
    line.appendChild(msg);
    log.appendChild(line);

    /* Auto-scroll */
    log.scrollTop = log.scrollHeight;
  }

  function updateBlocks(pct) {
    const blocksEl = $('boot-bar-blocks');
    if (!blocksEl) return;
    const filled = Math.floor((pct / 100) * TOTAL_BLOCKS);

    blocksEl.innerHTML = '';
    for (let i = 0; i < TOTAL_BLOCKS; i++) {
      const b = document.createElement('div');
      b.className = 'bar-block' + (i < filled ? '' : ' empty');
      blocksEl.appendChild(b);
    }

    $('bar-blocks-count').textContent = `${filled} / ${TOTAL_BLOCKS} BLOCKS`;
  }

  function updateBar(pct) {
    currentPct = pct;
    $('bar-pct').textContent = `${pct}%`;
    $('bar-speed').textContent = `${rand(800, 2400)} KB/s`;
    $('bar-eta').textContent = pct >= 100 ? 'ETA: 0s' : `ETA: ${rand(1, 8)}s`;

    /* Update progress bar role */
    const bar = document.querySelector('.boot-bar');
    if (bar) bar.setAttribute('aria-valuenow', pct);

    updateBlocks(pct);

    /* Update task label */
    const taskEl = $('bar-task');
    for (const [threshold, label] of [...TASKS].reverse()) {
      if (pct >= threshold) { taskEl.textContent = label; break; }
    }
  }

  /* Memory counter animation */
  function animateMemory() {
    let mem = 0;
    const target = 32768;
    const interval = setInterval(() => {
      mem = Math.min(mem + rand(200, 800), target);
      const el = $('mem-counter');
      if (el) el.textContent = mem.toLocaleString();
      if (mem >= target) clearInterval(interval);
    }, 60);
  }

  /* Main boot sequence */
  async function run() {
    animateMemory();
    fillBinaryBg();

    let logIdx = 0;
    let pct = 0;

    /* Phase 1: 0 → 89% at normal speed */
    while (pct < 89 && !skipped) {
      const step = rand(2, 7);
      pct = Math.min(pct + step, 89);
      updateBar(pct);

      /* Add a log line every ~10% */
      if (logIdx < LOG_MESSAGES.length - 4 && rand(0, 100) < 60) {
        const msg = LOG_MESSAGES[logIdx++];
        addLogLine(msg.text, msg.type);
      }
      await sleep(rand(60, 180));
    }

    if (skipped) return;

    /* Phase 2: Slow down 89 → 99 (tense pause) */
    $('chrome-status').textContent = 'FINALIZING';
    while (pct < 99 && !skipped) {
      pct++;
      updateBar(pct);
      /* Add remaining log messages slowly */
      if (logIdx < LOG_MESSAGES.length - 1) {
        addLogLine(LOG_MESSAGES[logIdx++].text, LOG_MESSAGES[logIdx - 1].type);
      }
      await sleep(rand(180, 380));
    }

    if (skipped) return;

    /* Phase 3: 99 → 100 with dramatic pause + glitch */
    await sleep(600);
    addLogLine('Finalizing data...', 'info');
    await sleep(400);
    addLogLine('Syncing blockchain nodes...', 'info');
    await sleep(300);

    /* Glitch flash at 99% */
    document.body.classList.add('glitch-body');
    await sleep(200);
    document.body.classList.remove('glitch-body');
    await sleep(100);

    pct = 100;
    updateBar(100);
    addLogLine('All systems nominal. Launching KZN Labs...', 'ok');
    $('chrome-status').textContent = 'COMPLETE';

    await sleep(600);
    await transition();
  }

  async function transition() {
    /* Screen shake */
    document.body.style.animation = 'glitch-body-anim 0.25s steps(2) forwards';
    await sleep(300);
    document.body.style.animation = '';

    /* Flash */
    $('boot-screen').classList.add('flash');
    await sleep(200);

    /* Hide boot, show access */
    $('boot-screen').classList.remove('active');
    $('access-screen').classList.add('active');

    await AccessScreen.run();
  }

  function skip() {
    if (skipped) return;
    skipped = true;
    updateBar(100);
    transition();
  }

  return { run, skip };
})();

/* ═══════════════════════════════════════════════════════════
   5. ACCESS SCREEN
═══════════════════════════════════════════════════════════ */
const AccessScreen = (() => {

  const LINES = [
    { text: '> Download complete.', cls: '', delay: 0 },
    { text: '> Accessing system...', cls: '', delay: 400 },
    { text: '', cls: '', delay: 800 },
    { text: '> Verifying credentials...', cls: '', delay: 1000 },
    { text: '> Identity: KZN_LABS_NODE_0x4B5A4E', cls: 't-cyan', delay: 1400 },
    { text: '', cls: '', delay: 1700 },
    { text: '[ ACCESS GRANTED ]', cls: 'granted', delay: 2000 },
    { text: '', cls: '', delay: 2600 },
    { text: '> Launching terminal interface...', cls: '', delay: 2800 },
  ];

  async function run() {
    const container = $('access-lines');
    Matrix.start();

    for (const line of LINES) {
      await sleep(line.delay > 0 ? (line.delay - (LINES.indexOf(line) > 0 ? LINES[LINES.indexOf(line) - 1].delay : 0)) : 0);
      const span = document.createElement('span');
      span.className = `access-line ${line.cls}`;
      span.textContent = line.text || '\u00A0';
      span.style.animationDelay = '0ms';
      container.appendChild(span);
    }

    await sleep(800);

    /* Transition to main terminal */
    $('access-screen').classList.add('flash');
    await sleep(200);
    $('access-screen').classList.remove('active');
    Terminal.init();
  }

  return { run };
})();

/* ═══════════════════════════════════════════════════════════
   6. MAIN TERMINAL ENGINE
═══════════════════════════════════════════════════════════ */
const Terminal = (() => {

  const TYPING_SPEED = 18; /* ms per char for typewriter */

  /* ── Command definitions ── */
  const COMMANDS = {

    help: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║       KZN LABS :: COMMAND INDEX      ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  about      →  Who we are', cls: 't-out' },
      { text: '  projects   →  Selected work & protocols', cls: 't-out' },
      { text: '  services   →  What we build', cls: 't-out' },
      { text: '  stack      →  Our toolchain', cls: 't-out' },
      { text: '  contact    →  Reach us', cls: 't-out' },
      { text: '  clear      →  Clear terminal', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  Type any command or click the buttons below.', cls: 't-dim' },
    ],

    about: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║          ABOUT :: KZN LABS           ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  KZN Labs (Kaizen Labs) is a blockchain research', cls: 't-out' },
      { text: '  and development collective.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  We are a team of protocol engineers, cryptographers,', cls: 't-out' },
      { text: '  and systems architects operating at the bleeding edge', cls: 't-out' },
      { text: '  of decentralized infrastructure.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  PHILOSOPHY:', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  Kaizen (改善) = Continuous Improvement.', cls: 't-cyan' },
      { text: '  We refine. We optimize. We ship.', cls: 't-out' },
      { text: '  Zero shortcuts. Zero compromises.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  METRICS:', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  ► 12   protocols shipped to mainnet', cls: 't-out' },
      { text: '  ► 48   security audits completed', cls: 't-out' },
      { text: '  ► $2.4B TVL secured across deployments', cls: 't-out' },
      { text: '  ► 0    critical exploits in production', cls: 't-out' },
      { text: '  ► 5    years active on-chain', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [Type "projects" to see our work]', cls: 't-dim' },
    ],

    projects: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║        PROJECTS :: SELECTED WORK     ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  [001] KZN SWAP', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  Concentrated liquidity AMM with dynamic fee tiers.', cls: 't-out' },
      { text: '  60% lower gas via tick-bitmap compression.', cls: 't-out' },
      { text: '  STACK: Solidity | Foundry | Uniswap V4', cls: 't-dim' },
      { text: '  TVL: $840M  |  TXNS: 2.1M+', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  [002] CHAINRELAY', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  Trustless cross-chain message passing layer.', cls: 't-out' },
      { text: '  14 chains. Sub-5s finality. No trusted intermediaries.', cls: 't-out' },
      { text: '  STACK: Rust | Solidity | IBC', cls: 't-dim' },
      { text: '  VOLUME: $1.2B  |  CHAINS: 14', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  [003] SHIELDAUDIT', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  Automated static analysis + formal verification.', cls: 't-out' },
      { text: '  Catches 94% of known vulnerability classes in CI.', cls: 't-out' },
      { text: '  STACK: Slither | Echidna | Python', cls: 't-dim' },
      { text: '  BUGS FOUND: 340+  |  PROTOCOLS: 30+', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  [004] ZKPROVE', cls: 't-accent' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  ZK-SNARK private identity & selective disclosure.', cls: 't-out' },
      { text: '  Integrated with 8 DeFi platforms for compliant access.', cls: 't-out' },
      { text: '  STACK: Circom | Groth16 | Noir', cls: 't-dim' },
      { text: '  USERS: 120K+  |  PROOFS: 4.5M', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  [Type "services" to see what we offer]', cls: 't-dim' },
    ],

    services: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║         SERVICES :: WHAT WE BUILD    ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  [01] SMART CONTRACT ENGINEERING', cls: 't-accent' },
      { text: '       Gas-optimized Solidity & Vyper. ERC standards,', cls: 't-out' },
      { text: '       AMMs, lending, governance, proxy patterns.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [02] PROTOCOL ARCHITECTURE', cls: 't-accent' },
      { text: '       Tokenomics, mechanism design, cross-chain', cls: 't-out' },
      { text: '       messaging, oracle integration, liquidity design.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [03] SECURITY AUDITING', cls: 't-accent' },
      { text: '       Manual review + fuzzing + formal verification.', cls: 't-out' },
      { text: '       Economic attack modeling. Post-audit support.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [04] dAPP DEVELOPMENT', cls: 't-accent' },
      { text: '       Full-stack Web3 apps. Subgraph indexing.', cls: 't-out' },
      { text: '       Wallet connect. Real-time on-chain data.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [05] ZK & CRYPTOGRAPHY', cls: 't-accent' },
      { text: '       SNARK/STARK circuits. Private credentials.', cls: 't-out' },
      { text: '       ZK rollup components. Proof aggregation.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [06] MEV & SEARCHER INFRA', cls: 't-accent' },
      { text: '       Flashbots integration. Arbitrage bots.', cls: 't-out' },
      { text: '       Liquidation systems. Order flow analysis.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [Type "contact" to start a project]', cls: 't-dim' },
    ],

    stack: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║          STACK :: OUR TOOLCHAIN      ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  LANGUAGES:', cls: 't-accent' },
      { text: '  Solidity | Rust | Go | Python | TypeScript | Noir', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  FRAMEWORKS & TOOLS:', cls: 't-accent' },
      { text: '  Foundry | Hardhat | Slither | Echidna', cls: 't-out' },
      { text: '  The Graph | Chainlink | OpenZeppelin', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  CHAINS & PROTOCOLS:', cls: 't-accent' },
      { text: '  Ethereum | Base | Solana | Arbitrum', cls: 't-out' },
      { text: '  Optimism | zkSync | Polygon | Avalanche', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  ZK STACK:', cls: 't-accent' },
      { text: '  Circom | Groth16 | PLONK | Halo2 | Noir', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  INFRA:', cls: 't-accent' },
      { text: '  gRPC | Redis | Docker | Kubernetes | AWS', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  SECURITY:', cls: 't-accent' },
      { text: '  Echidna | Mythril | Manticore | Certora | Halmos', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  [Type "contact" to hire us]', cls: 't-dim' },
    ],

    contact: () => [
      { text: '╔══════════════════════════════════════╗', cls: 't-border' },
      { text: '║          CONTACT :: REACH US         ║', cls: 't-head' },
      { text: '╚══════════════════════════════════════╝', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  We are selective about the projects we take on.', cls: 't-out' },
      { text: '  We take the work seriously. Always.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  EMAIL:', cls: 't-accent' },
      { text: '  ► gm@kznlabs.xyz', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  TWITTER / X:', cls: 't-accent' },
      { text: '  ► https://x.com/KZNlabs', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  GITHUB:', cls: 't-accent' },
      { text: '  ► https://github.com/KZN-Labs', cls: 't-cyan' },
      { text: '', cls: 't-blank' },
      { text: '  RESPONSE TIME:', cls: 't-accent' },
      { text: '  ► Within 48 hours on business days.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
      { text: '  "Continuously improving. Forever shipping."', cls: 't-dim' },
      { text: '  ──────────────────────────────────────', cls: 't-border' },
    ],

    clear: () => {
      clearTerminal();
      return null; /* null = don't print anything */
    },

    /* Easter egg */
    whoami: () => [
      { text: '  root@kzn-labs — blockchain architect', cls: 't-out' },
    ],

    ls: () => [
      { text: '  contracts/  audits/  zk-circuits/  protocols/  README.md', cls: 't-out' },
    ],

    pwd: () => [
      { text: '  /home/kzn/blockchain/mainnet', cls: 't-out' },
    ],

    'cat README.md': () => [
      { text: '  # KZN Labs', cls: 't-head' },
      { text: '  A blockchain R&D collective.', cls: 't-out' },
      { text: '  Refine. Optimize. Ship.', cls: 't-cyan' },
    ],

    status: () => [
      { text: '  SYSTEM STATUS:', cls: 't-accent' },
      { text: `  Block height : ${(21874332 + rand(0, 50)).toLocaleString()}`, cls: 't-out' },
      { text: `  Gas price    : ${rand(8, 25)} gwei`, cls: 't-out' },
      { text: `  ETH price    : $${(2800 + rand(-100, 200)).toLocaleString()}`, cls: 't-out' },
      { text: '  Chain        : Ethereum Mainnet', cls: 't-out' },
      { text: '  Node status  : ◉ SYNCED', cls: 't-cyan' },
    ],

    /* Default / not found */
    __notfound__: cmd => [
      { text: `  Command not found: ${cmd}`, cls: 't-red' },
      { text: '  Type "help" to see available commands.', cls: 't-dim' },
    ],
  };

  /* ── State ── */
  let outputEl, inputEl, displayEl;
  let history = [];
  let historyIdx = -1;
  let isTyping = false;
  let typeQueue = [];

  /* ── Init terminal ── */
  function init() {
    $('terminal-screen').classList.add('active');

    outputEl  = $('term-body');
    inputEl   = $('cmd-input');
    displayEl = $('input-display');

    bindInput();
    bindHints();
    startLiveCounters();

    /* Welcome message */
    printWelcome();
  }

  /* ── Welcome sequence ── */
  async function printWelcome() {
    const lines = [
      { text: '┌─────────────────────────────────────────────────────┐', cls: 't-border' },
      { text: '│                                                     │', cls: 't-border' },
      { text: '│   ██╗  ██╗███████╗███╗   ██╗  LABS                 │', cls: 't-head' },
      { text: '│   ██║ ██╔╝╚══███╔╝████╗  ██║  BLOCKCHAIN R&D       │', cls: 't-head' },
      { text: '│   █████╔╝   ███╔╝ ██╔██╗ ██║  COLLECTIVE           │', cls: 't-head' },
      { text: '│   ██╔═██╗  ███╔╝  ██║╚██╗██║                       │', cls: 't-head' },
      { text: '│   ██║  ██╗███████╗██║ ╚████║  v2.4.1               │', cls: 't-head' },
      { text: '│   ╚═╝  ╚═╝╚══════╝╚═╝  ╚═══╝                       │', cls: 't-head' },
      { text: '│                                                     │', cls: 't-border' },
      { text: '└─────────────────────────────────────────────────────┘', cls: 't-border' },
      { text: '', cls: 't-blank' },
      { text: '  Refine. Optimize. Ship.', cls: 't-cyan' },
      { text: '  A blockchain research & development collective.', cls: 't-out' },
      { text: '', cls: 't-blank' },
      { text: '  Type "help" to see available commands.', cls: 't-dim' },
      { text: '  Type "about", "projects", "services", "stack", "contact"', cls: 't-dim' },
      { text: '', cls: 't-blank' },
    ];

    await typeLinesSequential(lines, 8);
    focusInput();
  }

  /* ── Type lines sequentially (fast) ── */
  async function typeLinesSequential(lines, speed = TYPING_SPEED) {
    for (const line of lines) {
      await printLine(line.text, line.cls, speed);
    }
  }

  /* ── Print a single line with typewriter effect ── */
  function printLine(text, cls = 't-out', speed = TYPING_SPEED) {
    return new Promise(resolve => {
      const el = document.createElement('span');
      el.className = `t-line ${cls}`;
      outputEl.appendChild(el);
      scrollBottom();

      if (!text || text === '') {
        el.innerHTML = '&nbsp;';
        return resolve();
      }

      let i = 0;
      function nextChar() {
        if (i < text.length) {
          el.textContent += text[i++];
          scrollBottom();
          setTimeout(nextChar, speed + rand(-3, 5));
        } else {
          resolve();
        }
      }
      nextChar();
    });
  }

  /* ── Print command echo ── */
  async function printCommand(cmd) {
    const el = document.createElement('span');
    el.className = 't-line t-cmd';
    el.textContent = cmd;
    outputEl.appendChild(el);
    scrollBottom();
  }

  /* ── Execute command ── */
  async function execute(raw) {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;

    /* Add to history */
    history.unshift(raw);
    historyIdx = -1;

    await printCommand(raw);

    let lines;
    if (COMMANDS[cmd]) {
      const result = COMMANDS[cmd](cmd);
      if (result === null) return; /* clear command */
      lines = result;
    } else if (COMMANDS[raw.trim()]) {
      /* for "cat README.md" style */
      const result = COMMANDS[raw.trim()](raw.trim());
      lines = result;
    } else {
      lines = COMMANDS.__notfound__(cmd);
    }

    /* Add blank line before output */
    const spacer = document.createElement('span');
    spacer.className = 't-line t-blank';
    spacer.innerHTML = '&nbsp;';
    outputEl.appendChild(spacer);

    await typeLinesSequential(lines, TYPING_SPEED);

    const spacer2 = document.createElement('span');
    spacer2.className = 't-line t-blank';
    spacer2.innerHTML = '&nbsp;';
    outputEl.appendChild(spacer2);

    scrollBottom();
    focusInput();
  }

  /* ── Clear terminal ── */
  function clearTerminal() {
    outputEl.innerHTML = '';
    printWelcome();
  }

  /* ── Scroll to bottom ── */
  function scrollBottom() {
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  /* ── Focus input ── */
  function focusInput() {
    if (inputEl) inputEl.focus();
  }

  /* ── Bind keyboard input ── */
  function bindInput() {
    /* Click anywhere on terminal body to focus input */
    document.getElementById('terminal-screen').addEventListener('click', () => {
      focusInput();
    });

    inputEl.addEventListener('input', () => {
      displayEl.textContent = inputEl.value;
    });

    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const val = inputEl.value;
        inputEl.value = '';
        displayEl.textContent = '';
        execute(val);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (historyIdx < history.length - 1) {
          historyIdx++;
          inputEl.value = history[historyIdx];
          displayEl.textContent = inputEl.value;
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (historyIdx > 0) {
          historyIdx--;
          inputEl.value = history[historyIdx];
          displayEl.textContent = inputEl.value;
        } else {
          historyIdx = -1;
          inputEl.value = '';
          displayEl.textContent = '';
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        /* Basic tab completion */
        const val = inputEl.value.toLowerCase();
        const match = Object.keys(COMMANDS).find(k => k !== '__notfound__' && k.startsWith(val));
        if (match) {
          inputEl.value = match;
          displayEl.textContent = match;
        }
      }
    });
  }

  /* ── Bind hint buttons ── */
  function bindHints() {
    document.querySelectorAll('.hint-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.cmd;
        inputEl.value = '';
        displayEl.textContent = '';
        execute(cmd);
      });
    });
  }

  /* ── Live counters in status bar ── */
  function startLiveCounters() {
    let block = 21874332;
    let gas   = rand(10, 20);

    setInterval(() => {
      block += rand(0, 1);
      gas = clampGas(gas + rand(-2, 2));

      const bEl = $('block-counter');
      const gEl = $('gas-counter');
      if (bEl) bEl.textContent = block.toLocaleString();
      if (gEl) gEl.textContent = gas;
    }, 3000);
  }

  function clampGas(v) {
    return Math.max(5, Math.min(40, v));
  }

  return { init };
})();

/* ═══════════════════════════════════════════════════════════
   7. SKIP HANDLER
═══════════════════════════════════════════════════════════ */
function initSkip() {
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const bootScreen = $('boot-screen');
      if (bootScreen && bootScreen.classList.contains('active')) {
        Boot.skip();
      }
    }
  });

  const bootWindow = document.querySelector('.boot-window');
  if (bootWindow) {
    bootWindow.addEventListener('click', () => {
      const bootScreen = $('boot-screen');
      if (bootScreen && bootScreen.classList.contains('active')) {
        Boot.skip();
      }
    });
  }
}

/* ═══════════════════════════════════════════════════════════
   8. MAIN ENTRY
═══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  startClocks();
  initSkip();
  Boot.run();
});
