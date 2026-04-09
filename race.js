// ============================================================
//  Race Page — BFS vs A* Live Race
// ============================================================

const RacePage = (() => {
  const ROWS = 15, COLS = 21;
  let sharedGrid = [], startCell = [1,1], goalCell = [ROWS-2, COLS-2];
  let raceRunning = false, raceFinished = false;
  let bfsTimer = null, astarTimer = null;
  let animSpeed = 18;

  // Race state
  let bfsExplored = [], bfsPath = [], bfsDone = false;
  let astarExplored = [], astarPath = [], astarDone = false;
  let bfsIdx = 0, astarIdx = 0;
  let bfsPathIdx = 0, astarPathIdx = 0;
  let startTime = 0;
  let bfsWinTime = 0, astarWinTime = 0;
  let bfsNodeCount = 0, astarNodeCount = 0;
  let winner = null;

  function createGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function render(container) {
    // Reset all state on re-render
    stopRace();
    bfsExplored = []; bfsPath = []; bfsDone = false; bfsIdx = 0; bfsPathIdx = 0;
    astarExplored = []; astarPath = []; astarDone = false; astarIdx = 0; astarPathIdx = 0;
    winner = null; raceFinished = false; raceRunning = false;
    bfsNodeCount = 0; astarNodeCount = 0;
    bfsTimer = null; astarTimer = null;

    container.innerHTML = `
      <div class="page-header">
        <div class="algo-badge a-star">Algorithm Race</div>
        <h2>🥊 BFS vs A* — Live Race</h2>
        <p>Both algorithms race on the <strong>same maze</strong>. Watch A*'s heuristic crush BFS!</p>
      </div>

      <div class="race-controls">
        <button id="btn-gen-race" class="btn-primary">⚡ Generate Maze</button>
        <button id="btn-start-race" class="btn-solve">🏁 Start Race!</button>
        <button id="btn-reset-race" class="btn-secondary">🔄 Reset</button>
        <div class="speed-control">
          <label>Speed</label>
          <input type="range" id="race-speed" min="5" max="80" value="18">
        </div>
      </div>

      <!-- Race Scoreboard -->
      <div class="race-scoreboard">
        <div class="race-lane bfs-lane">
          <div class="race-lane-header">
            <span class="race-algo-name">🔵 BFS</span>
            <span class="race-tag">Breadth-First Search</span>
          </div>
          <div class="race-stats-row">
            <div class="race-stat"><span id="bfs-nodes">0</span><span>Nodes</span></div>
            <div class="race-stat"><span id="bfs-path">—</span><span>Path</span></div>
            <div class="race-stat"><span id="bfs-time">—</span><span>Time (ms)</span></div>
          </div>
          <div class="race-status-text" id="bfs-status">Waiting...</div>
        </div>

        <div class="race-vs">VS</div>

        <div class="race-lane astar-lane">
          <div class="race-lane-header">
            <span class="race-algo-name">🟢 A*</span>
            <span class="race-tag">A* Heuristic Search</span>
          </div>
          <div class="race-stats-row">
            <div class="race-stat"><span id="astar-nodes">0</span><span>Nodes</span></div>
            <div class="race-stat"><span id="astar-path">—</span><span>Path</span></div>
            <div class="race-stat"><span id="astar-time">—</span><span>Time (ms)</span></div>
          </div>
          <div class="race-status-text" id="astar-status">Waiting...</div>
        </div>
      </div>

      <!-- Winner Banner (hidden initially) -->
      <div id="race-winner-banner" class="race-winner-banner" style="display:none"></div>

      <!-- Dual Grids -->
      <div class="race-grids">
        <div class="race-grid-wrapper">
          <div class="race-grid-label bfs-label">🔵 BFS Exploration</div>
          <div id="bfs-grid" class="maze-grid race-maze-grid"></div>
        </div>
        <div class="race-grid-wrapper">
          <div class="race-grid-label astar-label">🟢 A* Exploration</div>
          <div id="astar-grid" class="maze-grid race-maze-grid"></div>
        </div>
      </div>

      <!-- Comparison insight -->
      <div class="race-insight" id="race-insight" style="display:none">
        <h4>📊 Race Analysis</h4>
        <div id="race-insight-content"></div>
      </div>
    `;

    sharedGrid = window.AStarModule.generateMaze(ROWS, COLS);
    buildBothGrids();
    attachRaceEvents();

    window.XAI.update({
      algorithm: 'A* Search',
      reason: 'A* wins races because it uses heuristic (h = Manhattan distance) to prioritize cells closer to the goal. BFS blindly explores all directions equally.',
      whyNotMinimax: 'No adversarial game — this is path search.',
      whyNotCSP: 'No constraint satisfaction — this is navigation.',
      nodes: '—', time: '—', pathLength: null, confidence: 100
    });
  }

  function buildBothGrids() {
    buildGrid('bfs-grid');
    buildGrid('astar-grid');
  }

  function buildGrid(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    el.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'maze-cell';
        cell.id = `${id}-${r}-${c}`;
        applyBaseClass(cell, r, c);
        el.appendChild(cell);
      }
    }
  }

  function applyBaseClass(cell, r, c) {
    cell.className = 'maze-cell';
    if (r === startCell[0] && c === startCell[1]) cell.classList.add('start');
    else if (r === goalCell[0] && c === goalCell[1]) cell.classList.add('goal');
    else if (sharedGrid[r][c] === 1) cell.classList.add('wall');
  }

  function setCellClass(gridId, r, c, cls) {
    const cell = document.getElementById(`${gridId}-${r}-${c}`);
    if (!cell) return;
    if ((r === startCell[0] && c === startCell[1]) || (r === goalCell[0] && c === goalCell[1])) return;
    cell.className = 'maze-cell ' + cls;
  }

  function attachRaceEvents() {
    document.getElementById('btn-gen-race').addEventListener('click', () => {
      if (raceRunning) return;
      stopRace();
      sharedGrid = window.AStarModule.generateMaze(ROWS, COLS);
      buildBothGrids();
      resetRaceState();
    });

    document.getElementById('btn-reset-race').addEventListener('click', () => {
      stopRace();
      buildBothGrids();
      resetRaceState();
    });

    document.getElementById('btn-start-race').addEventListener('click', startRace);

    document.getElementById('race-speed').addEventListener('input', e => {
      animSpeed = 90 - parseInt(e.target.value);
    });
  }

  function resetRaceState() {
    bfsExplored = []; bfsPath = []; bfsDone = false; bfsIdx = 0; bfsPathIdx = 0;
    astarExplored = []; astarPath = []; astarDone = false; astarIdx = 0; astarPathIdx = 0;
    winner = null; raceFinished = false; bfsNodeCount = 0; astarNodeCount = 0;
    setEl('bfs-nodes', '0'); setEl('astar-nodes', '0');
    setEl('bfs-path', '—'); setEl('astar-path', '—');
    setEl('bfs-time', '—'); setEl('astar-time', '—');
    setEl('bfs-status', 'Waiting...'); setEl('astar-status', 'Waiting...');
    const banner = document.getElementById('race-winner-banner');
    if (banner) banner.style.display = 'none';
    const insight = document.getElementById('race-insight');
    if (insight) insight.style.display = 'none';
    document.querySelectorAll('.race-lane').forEach(l => l.classList.remove('race-won', 'race-lost'));
  }

  function startRace() {
    if (raceRunning || raceFinished) {
      stopRace();
      buildBothGrids();
      resetRaceState();
    }

    // Run both algorithms upfront to get steps
    const t0 = performance.now();
    const bfsResult = window.BFSModule.runBFS(sharedGrid, startCell, goalCell);
    const bfsComputeTime = performance.now() - t0;

    const t1 = performance.now();
    const astarResult = window.AStarModule.runAStar(sharedGrid, startCell, goalCell);
    const astarComputeTime = performance.now() - t1;

    bfsExplored = bfsResult.explored;
    bfsPath = bfsResult.path;
    astarExplored = astarResult.explored;
    astarPath = astarResult.path;

    raceRunning = true;
    startTime = performance.now();

    setEl('bfs-status', '🔵 Searching...');
    setEl('astar-status', '🟢 Searching...');

    // Animate both grids in parallel with independent timers
    animateBFS(bfsResult, bfsComputeTime);
    animateAStar(astarResult, astarComputeTime);
  }

  function animateBFS(result, computeTime) {
    let i = 0;
    function step() {
      if (i < result.explored.length) {
        const [r, c] = result.explored[i];
        setCellClass('bfs-grid', r, c, 'explored');
        bfsNodeCount = i + 1;
        setEl('bfs-nodes', bfsNodeCount);
        i++;
        bfsTimer = setTimeout(step, animSpeed);
      } else {
        // Animate path
        animateBFSPath(result.path, 0, computeTime);
      }
    }
    step();
  }

  function animateBFSPath(path, i, computeTime) {
    if (i >= path.length) {
      bfsDone = true;
      const elapsed = computeTime.toFixed(1);
      bfsWinTime = parseFloat(elapsed);
      setEl('bfs-path', path.length + ' cells');
      setEl('bfs-time', elapsed + ' ms');
      setEl('bfs-status', '✅ Done!');
      checkRaceFinished();
      return;
    }
    const [r, c] = path[i];
    setCellClass('bfs-grid', r, c, 'path');
    bfsTimer = setTimeout(() => animateBFSPath(path, i + 1, computeTime), animSpeed * 1.5);
  }

  function animateAStar(result, computeTime) {
    let i = 0;
    function step() {
      if (i < result.explored.length) {
        const [r, c] = result.explored[i];
        setCellClass('astar-grid', r, c, 'explored');
        astarNodeCount = i + 1;
        setEl('astar-nodes', astarNodeCount);
        i++;
        astarTimer = setTimeout(step, animSpeed);
      } else {
        animateAStarPath(result.path, 0, computeTime);
      }
    }
    step();
  }

  function animateAStarPath(path, i, computeTime) {
    if (i >= path.length) {
      astarDone = true;
      const elapsed = computeTime.toFixed(1);
      astarWinTime = parseFloat(elapsed);
      setEl('astar-path', path.length + ' cells');
      setEl('astar-time', elapsed + ' ms');
      setEl('astar-status', '✅ Done!');
      checkRaceFinished();
      return;
    }
    const [r, c] = path[i];
    setCellClass('astar-grid', r, c, 'path');
    astarTimer = setTimeout(() => animateAStarPath(path, i + 1, computeTime), animSpeed * 1.5);
  }

  function checkRaceFinished() {
    if (!bfsDone || !astarDone) return;
    raceRunning = false; raceFinished = true;

    const bfsNodes = bfsExplored.length;
    const astarNodes = astarExplored.length;
    const nodesSaved = bfsNodes - astarNodes;
    const pctFaster = Math.round((nodesSaved / bfsNodes) * 100);

    // Determine winner (fewer nodes explored = smarter search)
    const bfsLane = document.querySelector('.bfs-lane');
    const astarLane = document.querySelector('.astar-lane');

    if (astarNodes < bfsNodes) {
      winner = 'A*';
      if (astarLane) astarLane.classList.add('race-won');
      if (bfsLane) bfsLane.classList.add('race-lost');
      showBanner(`🏆 A* WINS! Explored ${nodesSaved} fewer nodes (${pctFaster}% smarter)`, 'astar');
    } else {
      winner = 'BFS';
      if (bfsLane) bfsLane.classList.add('race-won');
      if (astarLane) astarLane.classList.add('race-lost');
      showBanner('🏆 BFS wins this one — unusual case!', 'bfs');
    }

    if (window.Confetti) window.Confetti.burst();
    if (window.Toast) window.Toast.show(`🏁 Race over! ${winner} wins with ${Math.min(bfsNodes, astarNodes)} nodes`, 'success');

    // Show insight
    showInsight(bfsNodes, astarNodes, bfsPath.length, astarPath.length, nodesSaved, pctFaster);

    // Update XAI
    window.XAI.update({
      algorithm: 'A* Search',
      reason: `A* explored only ${astarNodes} nodes vs BFS's ${bfsNodes} — ${pctFaster}% fewer! This is because A* uses the Manhattan heuristic h(n) = |row_goal - row_curr| + |col_goal - col_curr| to prioritize cells closer to the goal, while BFS blindly expands all neighbors equally.`,
      whyNotMinimax: 'No adversarial game present.',
      whyNotCSP: 'No hard constraints — spatial navigation.',
      nodes: astarNodes, time: astarWinTime, pathLength: astarPath.length, confidence: 100
    });
  }

  function showBanner(msg, type) {
    const banner = document.getElementById('race-winner-banner');
    if (!banner) return;
    banner.textContent = msg;
    banner.className = `race-winner-banner race-banner-${type}`;
    banner.style.display = 'block';
    banner.style.animation = 'none';
    requestAnimationFrame(() => { banner.style.animation = ''; });
  }

  function showInsight(bfsN, astarN, bfsP, astarP, saved, pct) {
    const el = document.getElementById('race-insight');
    const content = document.getElementById('race-insight-content');
    if (!el || !content) return;

    content.innerHTML = `
      <div class="insight-grid">
        <div class="insight-item">
          <span class="insight-label">🔵 BFS Nodes</span>
          <div class="insight-bar-wrap">
            <div class="insight-bar bfs-bar" style="width:100%"></div>
            <span>${bfsN}</span>
          </div>
        </div>
        <div class="insight-item">
          <span class="insight-label">🟢 A* Nodes</span>
          <div class="insight-bar-wrap">
            <div class="insight-bar astar-bar" style="width:${bfsN > 0 ? Math.round((astarN/bfsN)*100) : 100}%"></div>
            <span>${astarN}</span>
          </div>
        </div>
        <div class="insight-item">
          <span class="insight-label">📏 BFS Path</span>
          <div class="insight-bar-wrap">
            <div class="insight-bar path-bar" style="width:100%"></div>
            <span>${bfsP} cells</span>
          </div>
        </div>
        <div class="insight-item">
          <span class="insight-label">📏 A* Path</span>
          <div class="insight-bar-wrap">
            <div class="insight-bar path-bar-a" style="width:${bfsP > 0 ? Math.round((astarP/bfsP)*100) : 100}%"></div>
            <span>${astarP} cells</span>
          </div>
        </div>
      </div>
      <div class="insight-conclusion">
        💡 <strong>Why A* wins:</strong> A* used heuristic guidance to skip ${saved} unnecessary nodes (${pct}% reduction).
        BFS explores like a flood — it doesn\'t know which direction leads to the goal.
        A* always prioritizes cells with lower f = g + h, heading straight toward the target.
      </div>
    `;
    el.style.display = 'block';
  }

  function stopRace() {
    if (bfsTimer) clearTimeout(bfsTimer);
    if (astarTimer) clearTimeout(astarTimer);
    raceRunning = false;
  }

  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  return { render };
})();

window.RacePage = RacePage;
