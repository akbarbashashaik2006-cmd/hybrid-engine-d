// ============================================================
//  Sudoku Page Module — CSP Backtracking Visualizer
// ============================================================

const SudokuPage = (() => {
  let currentGrid = null;
  let originalGrid = null;
  let isAnimating = false;
  let animTimer = null;
  let animSpeed = 20;

  function render(container) {
    // Reset animation state on re-render
    if (animTimer) { clearTimeout(animTimer); animTimer = null; }
    isAnimating = false;

    container.innerHTML = `
      <div class="page-header">
        <div class="algo-badge csp">CSP Backtracking</div>
        <h2>Sudoku Solver</h2>
        <p>Select a difficulty or enter your own puzzle. Watch CSP backtracking solve it live.</p>
      </div>
      <div class="sudoku-controls">
        <div class="difficulty-btns">
          <button class="btn-diff active" data-diff="easy">Easy</button>
          <button class="btn-diff" data-diff="medium">Medium</button>
          <button class="btn-diff" data-diff="hard">Hard</button>
        </div>
        <button id="btn-solve-sudoku" class="btn-solve"><span>🧩</span> Solve with CSP</button>
        <button id="btn-instant-solve" class="btn-secondary"><span>⚡</span> Instant Solve</button>
        <button id="btn-reset-sudoku" class="btn-secondary"><span>🔄</span> Reset</button>
        <div class="speed-control">
          <label>Anim Speed</label>
          <input type="range" id="sudoku-speed" min="5" max="100" value="20">
        </div>
      </div>
      <div class="sudoku-wrapper">
        <div id="sudoku-grid" class="sudoku-grid"></div>
        <div class="sudoku-sidebar">
          <div class="sudoku-stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-label">Steps Taken</div>
            <div class="stat-val" id="stat-steps">—</div>
          </div>
          <div class="sudoku-stat-card">
            <div class="stat-icon">↩️</div>
            <div class="stat-label">Backtracks</div>
            <div class="stat-val" id="stat-backtracks">—</div>
          </div>
          <div class="sudoku-stat-card">
            <div class="stat-icon">⏱️</div>
            <div class="stat-label">Time (ms)</div>
            <div class="stat-val" id="stat-time">—</div>
          </div>
          <div class="csp-explanation">
            <h4>How CSP Works</h4>
            <ul>
              <li>🟢 <strong>Place</strong> — try a number</li>
              <li>🔴 <strong>Backtrack</strong> — constraint violated, try next</li>
              <li>✅ <strong>Done</strong> — all constraints satisfied</li>
            </ul>
            <p>MRV heuristic: always picks the cell with the <em>fewest valid options</em> first.</p>
          </div>
        </div>
      </div>
      <div id="sudoku-status" class="maze-status"></div>
    `;

    loadDifficulty('easy');
    attachSudokuEvents();
  }

  function attachSudokuEvents() {
    document.querySelectorAll('.btn-diff').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isAnimating) return;
        document.querySelectorAll('.btn-diff').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadDifficulty(btn.dataset.diff);
      });
    });

    const speedSlider = document.getElementById('sudoku-speed');
    if (speedSlider) speedSlider.addEventListener('input', e => { animSpeed = 110 - parseInt(e.target.value); });

    document.getElementById('btn-solve-sudoku').addEventListener('click', solveAnimated);
    document.getElementById('btn-instant-solve').addEventListener('click', solveInstant);
    document.getElementById('btn-reset-sudoku').addEventListener('click', () => {
      if (animTimer) clearTimeout(animTimer);
      isAnimating = false;
      currentGrid = originalGrid.map(r => [...r]);
      buildGridDOM();
      resetStats();
      setStatus('', '');
    });
  }

  function loadDifficulty(diff) {
    if (animTimer) clearTimeout(animTimer);
    isAnimating = false;
    const puzzle = window.CSPModule.PUZZLES[diff];
    originalGrid = puzzle.map(r => [...r]);
    currentGrid = puzzle.map(r => [...r]);
    buildGridDOM();
    resetStats();
    setStatus('', '');
  }

  function buildGridDOM() {
    const gridEl = document.getElementById('sudoku-grid');
    if (!gridEl) return;
    gridEl.innerHTML = '';
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const cell = document.createElement('div');
        cell.className = 'sudoku-cell';
        cell.id = `sc-${r}-${c}`;
        // Box border highlighting
        const boxR = Math.floor(r / 3), boxC = Math.floor(c / 3);
        if ((boxR + boxC) % 2 === 0) cell.classList.add('box-even');
        else cell.classList.add('box-odd');

        if (currentGrid[r][c] !== 0) {
          cell.textContent = currentGrid[r][c];
          cell.classList.add('given');
        } else {
          cell.textContent = '';
        }
        gridEl.appendChild(cell);
      }
    }
  }

  function setCellValue(r, c, val, cls) {
    const cell = document.getElementById(`sc-${r}-${c}`);
    if (!cell) return;
    cell.textContent = val === 0 ? '' : val;
    // keep given class
    if (!cell.classList.contains('given')) {
      cell.className = `sudoku-cell ${(Math.floor(r/3) + Math.floor(c/3)) % 2 === 0 ? 'box-even' : 'box-odd'} ${cls}`;
    }
  }

  function solveInstant() {
    if (isAnimating) return;
    const gridCopy = originalGrid.map(r => [...r]);
    const t0 = performance.now();
    const result = window.CSPModule.solveSudoku(gridCopy);
    const elapsed = (performance.now() - t0).toFixed(2);

    if (!result.solved) { setStatus('error', '⚠️ Puzzle has no solution!'); return; }

    // Instantly fill grid
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (originalGrid[r][c] === 0) {
          setCellValue(r, c, result.grid[r][c], 'solved-cell');
        }
      }
    }
    document.getElementById('stat-steps').textContent = result.totalSteps;
    document.getElementById('stat-backtracks').textContent = result.backtracks;
    document.getElementById('stat-time').textContent = elapsed;
    setStatus('success', `✅ Solved instantly! ${result.totalSteps} steps, ${result.backtracks} backtracks, ${elapsed}ms`);
    if (window.Confetti) window.Confetti.burst();
    if (window.Toast) window.Toast.show(`🧩 Sudoku solved in ${elapsed}ms!`, 'success');
    updateXAI(result, elapsed);
  }

  function solveAnimated() {
    if (isAnimating) return;
    // Reset visual to original
    currentGrid = originalGrid.map(r => [...r]);
    buildGridDOM();
    resetStats();

    const gridCopy = originalGrid.map(r => [...r]);
    const t0 = performance.now();
    const result = window.CSPModule.solveSudoku(gridCopy);
    const elapsed = (performance.now() - t0).toFixed(2);

    if (!result.solved) { setStatus('error', '⚠️ Puzzle has no solution!'); return; }

    isAnimating = true;
    playSteps(result.steps, 0, result, elapsed);
    updateXAI(result, elapsed);
  }

  function playSteps(steps, i, result, elapsed) {
    if (i >= steps.length) {
      isAnimating = false;
      document.getElementById('stat-steps').textContent = result.totalSteps;
      document.getElementById('stat-backtracks').textContent = result.backtracks;
      document.getElementById('stat-time').textContent = elapsed;
      setStatus('success', `✅ Solved! ${result.totalSteps} steps, ${result.backtracks} backtracks, ${elapsed}ms`);
      if (window.Confetti) window.Confetti.burst();
      if (window.Toast) window.Toast.show(`🧩 CSP solved the puzzle in ${result.backtracks} backtracks!`, 'success');
      return;
    }
    const step = steps[i];
    if (step.type === 'place') {
      setCellValue(step.row, step.col, step.val, 'placing');
      // Update live counters
      const sEl = document.getElementById('stat-steps');
      if (sEl) sEl.textContent = i + 1;
    } else if (step.type === 'backtrack') {
      setCellValue(step.row, step.col, 0, 'backtracking');
      const bEl = document.getElementById('stat-backtracks');
      if (bEl) bEl.textContent = parseInt(bEl.textContent || '0') + 1;
    }
    animTimer = setTimeout(() => playSteps(steps, i + 1, result, elapsed), animSpeed);
  }

  function resetStats() {
    ['stat-steps','stat-backtracks','stat-time'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = '—';
    });
  }

  function setStatus(type, msg) {
    const el = document.getElementById('sudoku-status');
    if (el) { el.className = 'maze-status ' + type; el.textContent = msg; }
  }

  function updateXAI(result, elapsed) {
    window.XAI.update({
      algorithm: 'CSP — Backtracking + MRV Heuristic',
      reason: 'Sudoku is a classic Constraint Satisfaction Problem. Each cell is a variable; row, column, and box uniqueness are the constraints. Backtracking with MRV (Minimum Remaining Values) heuristic efficiently prunes the search space.',
      whyNotAStar: 'No spatial navigation needed — there is no “shortest path” objective. A* needs a start and goal cell, not 81 constrained variables.',
      whyNotMinimax: 'No opponent or adversarial strategy — all constraints are static. Minimax would face O(9^81) branching without constraint pruning.',
      nodes: result.totalSteps,
      time: elapsed,
      pathLength: null,
      confidence: 100
    });
  }

  return { render };
})();

window.SudokuPage = SudokuPage;
