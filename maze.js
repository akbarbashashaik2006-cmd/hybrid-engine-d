// ============================================================
//  Maze Page Module — A* Visualizer
// ============================================================

const MazePage = (() => {
  const ROWS = 15, COLS = 21;
  let grid = [], startCell = [1,1], goalCell = [ROWS-2, COLS-2];
  let isDrawing = false, drawMode = 0;
  let animationFrames = [], animSpeed = 30;
  let isAnimating = false, animTimer = null;

  function createGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  }

  function render(container) {
    // Reset state on re-render (e.g. switching tabs)
    clearAnimation();
    isDrawing = false;
    grid = createGrid();
    container.innerHTML = `
      <div class="page-header">
        <div class="algo-badge a-star">A* Search</div>
        <h2>Maze Pathfinder</h2>
        <p>Draw walls on the grid, then let A* find the optimal path.</p>
      </div>
      <div class="maze-controls">
        <button id="btn-gen-maze" class="btn-primary"><span>⚡</span> Generate Maze</button>
        <button id="btn-clear-maze" class="btn-secondary"><span>🗑️</span> Clear Grid</button>
        <button id="btn-solve-maze" class="btn-solve"><span>🚀</span> Solve with A*</button>
        <div class="speed-control">
          <label>Speed</label>
          <input type="range" id="speed-slider" min="5" max="120" value="30">
        </div>
      </div>
      <div class="maze-legend">
        <span class="legend-item"><span class="cell-demo start-demo"></span>Start</span>
        <span class="legend-item"><span class="cell-demo goal-demo"></span>Goal</span>
        <span class="legend-item"><span class="cell-demo wall-demo"></span>Wall</span>
        <span class="legend-item"><span class="cell-demo explored-demo"></span>Explored</span>
        <span class="legend-item"><span class="cell-demo path-demo"></span>Path</span>
      </div>
      <div class="maze-wrapper">
        <div id="maze-grid" class="maze-grid"></div>
      </div>
      <div id="maze-status" class="maze-status"></div>
    `;

    buildGridDOM();
    attachMazeEvents();
  }

  function buildGridDOM() {
    const gridEl = document.getElementById('maze-grid');
    if (!gridEl) return;
    gridEl.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    gridEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'maze-cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        updateCellClass(cell, r, c);
        gridEl.appendChild(cell);
      }
    }
  }

  function updateCellClass(cell, r, c) {
    cell.className = 'maze-cell';
    if (r === startCell[0] && c === startCell[1]) cell.classList.add('start');
    else if (r === goalCell[0] && c === goalCell[1]) cell.classList.add('goal');
    else if (grid[r][c] === 1) cell.classList.add('wall');
  }

  function updateCellById(r, c, cls) {
    const gridEl = document.getElementById('maze-grid');
    if (!gridEl) return;
    const idx = r * COLS + c;
    const cell = gridEl.children[idx];
    if (cell) {
      cell.className = 'maze-cell ' + cls;
    }
  }

  function attachMazeEvents() {
    const gridEl = document.getElementById('maze-grid');
    if (!gridEl) return;

    const speedSlider = document.getElementById('speed-slider');
    if (speedSlider) speedSlider.addEventListener('input', e => { animSpeed = 130 - parseInt(e.target.value); });

    gridEl.addEventListener('mousedown', e => {
      if (isAnimating) return;
      const cell = e.target.closest('.maze-cell');
      if (!cell) return;
      const r = +cell.dataset.r, c = +cell.dataset.c;
      if ((r === startCell[0] && c === startCell[1]) || (r === goalCell[0] && c === goalCell[1])) return;
      isDrawing = true;
      drawMode = grid[r][c] === 1 ? 0 : 1;
      toggleWall(r, c);
    });
    gridEl.addEventListener('mouseover', e => {
      if (!isDrawing || isAnimating) return;
      const cell = e.target.closest('.maze-cell');
      if (!cell) return;
      const r = +cell.dataset.r, c = +cell.dataset.c;
      if ((r === startCell[0] && c === startCell[1]) || (r === goalCell[0] && c === goalCell[1])) return;
      grid[r][c] = drawMode;
      updateCellById(r, c, drawMode === 1 ? 'wall' : '');
    });
    document.addEventListener('mouseup', () => { isDrawing = false; });

    document.getElementById('btn-gen-maze').addEventListener('click', () => {
      if (isAnimating) return;
      clearAnimation();
      grid = window.AStarModule.generateMaze(ROWS, COLS);
      buildGridDOM();
      showStatus('', '');
    });
    document.getElementById('btn-clear-maze').addEventListener('click', () => {
      if (isAnimating) return;
      clearAnimation();
      grid = createGrid();
      buildGridDOM();
      showStatus('', '');
    });
    document.getElementById('btn-solve-maze').addEventListener('click', runSolve);
  }

  function toggleWall(r, c) {
    grid[r][c] = drawMode;
    updateCellById(r, c, drawMode === 1 ? 'wall' : '');
  }

  function clearAnimation() {
    if (animTimer) clearTimeout(animTimer);
    isAnimating = false;
    animTimer = null;
  }

  function runSolve() {
    if (isAnimating) return;
    // Reset visual
    const gridEl = document.getElementById('maze-grid');
    if (!gridEl) return;
    [...gridEl.children].forEach(cell => {
      const r = +cell.dataset.r, c = +cell.dataset.c;
      updateCellById(r, c, '');
      updateCellClass(cell, r, c);
    });

    const t0 = performance.now();
    const result = window.AStarModule.runAStar(grid, startCell, goalCell);
    const elapsed = (performance.now() - t0).toFixed(2);

    if (!result.found) {
      showStatus('error', `⚠️ No path found! Nodes explored: ${result.nodesExplored}`);
      if (window.Toast) window.Toast.show('No path found — try removing some walls!', 'warning');
      window.XAI.update({
        algorithm: 'A* Search',
        reason: 'Shortest path search with Manhattan heuristic — but no path exists between start and goal.',
        whyNotMinimax: 'No adversarial game present.',
        whyNotCSP: 'No hard constraints to satisfy.',
        nodes: result.nodesExplored,
        time: elapsed,
        pathLength: 0,
        confidence: 100
      });
      return;
    }

    isAnimating = true;
    animateSteps(result, elapsed);

    window.XAI.update({
      algorithm: 'A* Search',
      reason: `A* selected because this is a pathfinding problem. It combines actual cost (g) and heuristic estimate (h = Manhattan distance) to find the optimal path faster than BFS or DFS.`,
      whyNotMinimax: 'No opponent or game logic present — Minimax requires two adversarial players.',
      whyNotCSP: 'No constraint satisfaction required — A* handles continuous spatial navigation.',
      nodes: result.nodesExplored,
      time: elapsed,
      pathLength: result.pathLength,
      confidence: 100
    });
  }

  function animateSteps(result, elapsed) {
    let i = 0;
    const explored = result.explored;
    const path = result.path;

    function stepExplore() {
      if (i < explored.length) {
        const [r, c] = explored[i];
        if (!(r === startCell[0] && c === startCell[1]) && !(r === goalCell[0] && c === goalCell[1])) {
          updateCellById(r, c, 'explored');
        }
        i++;
        animTimer = setTimeout(stepExplore, animSpeed);
      } else {
        animatePath(path, 0, elapsed);
      }
    }
    stepExplore();
  }

  function animatePath(path, i, elapsed) {
    if (i >= path.length) {
      isAnimating = false;
      showStatus('success', `✅ Path found! Length: ${path.length} cells | Time: ${elapsed}ms`);
      if (window.Confetti) window.Confetti.burst();
      if (window.Toast) window.Toast.show(`🗺️ A* solved! Path: ${path.length} cells in ${elapsed}ms`, 'success');
      return;
    }
    const [r, c] = path[i];
    if (!(r === startCell[0] && c === startCell[1]) && !(r === goalCell[0] && c === goalCell[1])) {
      updateCellById(r, c, 'path');
    }
    animTimer = setTimeout(() => animatePath(path, i + 1, elapsed), animSpeed * 2);
  }

  function showStatus(type, msg) {
    const el = document.getElementById('maze-status');
    if (el) { el.className = 'maze-status ' + type; el.textContent = msg; }
  }

  return { render };
})();

window.MazePage = MazePage;
