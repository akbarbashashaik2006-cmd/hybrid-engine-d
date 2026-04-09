// ============================================================
//  Game Page Module — Tic-Tac-Toe with Minimax AI
// ============================================================

// Polyfill for Canvas.roundRect if not supported
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
    const kappa = 0.5522848; // Magic number for circular arc approximation
    if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
    const radii = { tl: r.tl || 0, tr: r.tr || 0, br: r.br || 0, bl: r.bl || 0 };
    
    this.beginPath();
    this.moveTo(x + radii.tl, y);
    this.lineTo(x + w - radii.tr, y);
    this.bezierCurveTo(x + w - radii.tr * (1 - kappa), y, x + w, y + radii.tr * (1 - kappa), x + w, y + radii.tr);
    this.lineTo(x + w, y + h - radii.br);
    this.bezierCurveTo(x + w, y + h - radii.br * (1 - kappa), x + w - radii.br * (1 - kappa), y + h, x + w - radii.br, y + h);
    this.lineTo(x + radii.bl, y + h);
    this.bezierCurveTo(x + radii.bl * (1 - kappa), y + h, x, y + h - radii.bl * (1 - kappa), x, y + h - radii.bl);
    this.lineTo(x, y + radii.tl);
    this.bezierCurveTo(x, y + radii.tl * (1 - kappa), x + radii.tl * (1 - kappa), y, x + radii.tl, y);
    this.closePath();
  };
}

const GamePage = (() => {
  let board = Array(9).fill(null);
  let gameOver = false;
  let playerScore = 0, aiScore = 0, draws = 0;
  let moveHistory = [];

  function render(container) {
    // Reset game state on re-render
    board = Array(9).fill(null);
    gameOver = false;
    moveHistory = [];

    container.innerHTML = `
      <div class="page-header">
        <div class="algo-badge minimax">Minimax + Alpha-Beta</div>
        <h2>AI Tic-Tac-Toe</h2>
        <p>You are <strong>X</strong>. The AI is <strong>O</strong>. It uses Minimax — it never loses.</p>
      </div>
      <div class="ttt-layout">
        <div class="ttt-left">
          <div class="score-board">
            <div class="score-item"><span class="score-label">You (X)</span><span id="score-player" class="score-val">0</span></div>
            <div class="score-item draw"><span class="score-label">Draws</span><span id="score-draw" class="score-val">0</span></div>
            <div class="score-item ai"><span class="score-label">AI (O)</span><span id="score-ai" class="score-val">0</span></div>
          </div>
          <div id="ttt-status" class="ttt-status">Your turn — click a cell</div>
          <div id="ttt-board" class="ttt-board"></div>
          <div class="ttt-buttons">
            <button id="btn-reset-game" class="btn-primary">🔄 New Game</button>
          </div>
        </div>
        <div class="ttt-right">
          <div class="move-history-panel">
            <h3>Move Log</h3>
            <div id="move-log" class="move-log"></div>
          </div>
          <div id="ai-reasoning" class="ai-reasoning-box" style="display:none">
            <h3>🧠 AI Reasoning</h3>
            <p id="ai-reason-text"></p>
            <div id="move-scores-grid"></div>
          </div>
        </div>
      </div>

      <!-- Minimax Tree Visualizer -->
      <div id="tree-section" class="tree-section" style="display:none">
        <div class="tree-header">
          <h3>🌳 Minimax Decision Tree</h3>
          <span class="tree-subtitle">Showing AI's reasoning for the last move (depth 2)</span>
          <div class="tree-legend">
            <span class="tl-item tl-win">Win (+)</span>
            <span class="tl-item tl-draw">Draw (0)</span>
            <span class="tl-item tl-lose">Lose (-)</span>
            <span class="tl-item tl-best">Best Move</span>
          </div>
        </div>
        <div class="tree-canvas-wrap">
          <canvas id="tree-canvas" class="tree-canvas"></canvas>
        </div>
      </div>
    `;

    updateBoard();
    attachGameEvents();
    updateScores();
  }

  function attachGameEvents() {
    document.getElementById('btn-reset-game').addEventListener('click', resetGame);
  }

  function updateBoard() {
    const boardEl = document.getElementById('ttt-board');
    if (!boardEl) return;
    boardEl.innerHTML = '';
    board.forEach((cell, i) => {
      const div = document.createElement('div');
      div.className = `ttt-cell${cell ? ' taken' : ''}${cell === 'X' ? ' x-cell' : ''}${cell === 'O' ? ' o-cell' : ''}`;
      div.textContent = cell || '';
      div.dataset.i = i;
      if (!cell && !gameOver) {
        div.addEventListener('click', () => handlePlayerMove(i));
        div.classList.add('clickable');
      }
      boardEl.appendChild(div);
    });
  }

  function handlePlayerMove(i) {
    if (board[i] || gameOver) return;
    board[i] = 'X';
    moveHistory.push({ player: 'You (X)', cell: i, note: 'Human choice' });
    logMove();
    updateBoard();

    const result = window.MinimaxModule.getGameResult(board);
    if (result) { endGame(result); return; }

    // AI moves
    setStatus("🤖 AI is thinking...");
    const boardBefore = [...board];
    setTimeout(() => {
      const { bestMove, nodesExplored, reasoning, moveScores } = window.MinimaxModule.getBestMove(board);
      board[bestMove] = 'O';
      moveHistory.push({ player: 'AI (O)', cell: bestMove, note: reasoning });
      logMove();
      showAIReasoning(reasoning, moveScores, nodesExplored, boardBefore);
      updateBoard();

      const result2 = window.MinimaxModule.getGameResult(board);
      if (result2) { endGame(result2); return; }
      setStatus("Your turn — click a cell");
    }, 300);
  }

  function showAIReasoning(reasoning, moveScores, nodes, boardBefore) {
    const box = document.getElementById('ai-reasoning');
    const text = document.getElementById('ai-reason-text');
    const grid = document.getElementById('move-scores-grid');
    if (!box || !text || !grid) return;
    box.style.display = 'block';
    text.textContent = reasoning;

    // Show move scores heatmap
    grid.innerHTML = '<div class="ms-label">Move scores (higher = better for AI):</div>';
    const ms = document.createElement('div');
    ms.className = 'move-scores';
    for (let i = 0; i < 9; i++) {
      const sq = document.createElement('div');
      sq.className = 'ms-cell';
      const found = moveScores ? moveScores.find(m => m.index === i) : null;
      if (board[i] !== null) {
        // Cell is already taken
        sq.textContent = board[i] || '—';
        sq.classList.add('ms-taken');
      } else if (found) {
        sq.textContent = found.score > 0 ? '+' + found.score : found.score;
        sq.className += found.score > 0 ? ' ms-win' : found.score < 0 ? ' ms-lose' : ' ms-draw';
      } else {
        sq.textContent = '—';
      }
      ms.appendChild(sq);
    }
    grid.appendChild(ms);

    window.XAI.update({
      algorithm: 'Minimax (Alpha-Beta Pruning)',
      reason: 'This is a two-player zero-sum game. Minimax explores all possible future moves to guarantee optimal play by minimizing the opponent\'s maximum score.',
      whyNotAStar: 'No spatial grid or shortest-path objective — A* requires a navigable environment.',
      whyNotCSP: 'No hard constraints to satisfy — Minimax handles adversarial strategy.',
      nodes,
      time: '< 5',
      pathLength: null,
      confidence: 100
    });

    // Draw the Minimax Decision Tree
    if (boardBefore) setTimeout(() => drawTree(boardBefore), 50);
  }

  function endGame(result) {
    gameOver = true;
    if (result.winner === 'X') {
      playerScore++;
      setStatus('🎉 You win! Congratulations!');
      if (window.Confetti) window.Confetti.burst();
      if (window.Toast) window.Toast.show('🎉 You beat the AI! Amazing!', 'success');
    } else if (result.winner === 'O') {
      aiScore++;
      setStatus('🤖 AI wins! The Minimax algorithm is unbeatable.');
      if (window.Toast) window.Toast.show('🤖 Minimax wins — the algorithm is perfect!', 'ai');
    } else {
      draws++;
      setStatus("🤝 It's a draw! Perfect play by both sides.");
      if (window.Toast) window.Toast.show("🤝 Draw! Both sides played optimally.", 'info');
    }
    updateScores();

    // Highlight winning line
    if (result.line && result.line.length) {
      const boardEl = document.getElementById('ttt-board');
      result.line.forEach(idx => {
        if (boardEl && boardEl.children[idx]) {
          boardEl.children[idx].classList.add('win-cell');
        }
      });
    }
  }

  function resetGame() {
    board = Array(9).fill(null);
    gameOver = false;
    moveHistory = [];
    const box = document.getElementById('ai-reasoning');
    if (box) box.style.display = 'none';
    updateBoard();
    setStatus("Your turn — click a cell");
    logMove();
  }

  function updateScores() {
    const sp = document.getElementById('score-player');
    const sa = document.getElementById('score-ai');
    const sd = document.getElementById('score-draw');
    if (sp) sp.textContent = playerScore;
    if (sa) sa.textContent = aiScore;
    if (sd) sd.textContent = draws;
  }

  function setStatus(msg) {
    const el = document.getElementById('ttt-status');
    if (el) el.textContent = msg;
  }

  function logMove() {
    const log = document.getElementById('move-log');
    if (!log) return;
    log.innerHTML = moveHistory.slice().reverse().map((m, idx) => `
      <div class="log-entry ${m.player.startsWith('AI') ? 'ai-log' : 'player-log'}">
        <span class="log-num">#${moveHistory.length - idx}</span>
        <span class="log-who">${m.player}</span>
        <span class="log-cell">Cell ${m.cell + 1}</span>
        <span class="log-note">${m.note}</span>
      </div>
    `).join('');
  }

  // ---- Minimax Tree Visualizer ----
  function drawTree(boardBefore) {
    const section = document.getElementById('tree-section');
    const canvas = document.getElementById('tree-canvas');
    if (!section || !canvas) return;
    section.style.display = 'block';

    const tree = window.MinimaxModule.getTreeForMove([...boardBefore], 2);

    const NODE_W = 70, NODE_H = 70, H_GAP = 12, V_GAP = 55;
    const depth0Nodes = [tree];
    const depth1Nodes = tree.children;
    const depth2Nodes = depth1Nodes.flatMap(n => n.children);

    const totalWidth = Math.max(
      depth0Nodes.length * (NODE_W + H_GAP),
      depth1Nodes.length * (NODE_W + H_GAP),
      depth2Nodes.length * (NODE_W + H_GAP)
    ) + 40;
    const totalHeight = 3 * (NODE_H + V_GAP) + 30;

    canvas.width = Math.max(totalWidth, 700);
    canvas.height = totalHeight;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    function nodeColor(score) {
      if (score === null) return '#7c6af5';
      if (score > 0) return '#00f5d4';
      if (score < 0) return '#ff4d6d';
      return '#f5a623';
    }

    function xPos(idx, total) {
      const spacing = canvas.width / (total + 1);
      return spacing * (idx + 1);
    }

    function drawNode(node, x, y, isBest) {
      const s = node.score;
      const color = nodeColor(s);

      // Outer glow ring for best move
      if (isBest) {
        ctx.beginPath();
        ctx.arc(x, y + NODE_H / 2 + 8, NODE_W / 2 + 6, 0, Math.PI * 2);
        ctx.strokeStyle = '#f5a623';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Node background
      ctx.fillStyle = 'rgba(10,15,30,0.9)';
      ctx.beginPath();
      ctx.roundRect(x - NODE_W / 2, y, NODE_W, NODE_H, 8);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = isBest ? 2.5 : 1.5;
      ctx.stroke();

      // Mini board inside node
      const bSize = NODE_W - 16, bX = x - bSize / 2, bY = y + 6;
      const cSize = bSize / 3;
      for (let i = 0; i < 9; i++) {
        const cr = Math.floor(i / 3), cc = i % 3;
        const cx = bX + cc * cSize, cy = bY + cr * cSize;
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(cx + 1, cy + 1, cSize - 2, cSize - 2);
        if (node.board[i]) {
          ctx.fillStyle = node.board[i] === 'O' ? '#7c6af5' : '#00f5d4';
          ctx.font = `bold ${Math.floor(cSize * 0.55)}px Outfit, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.board[i], cx + cSize / 2, cy + cSize / 2);
        }
      }

      // Score label
      const label = s !== null ? (s > 0 ? `+${s}` : `${s}`) : '…';
      ctx.fillStyle = color;
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(label, x, y + NODE_H + 2);
    }

    function drawConnector(x1, y1, x2, y2, color) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1, y1 + 20, x2, y2 - 20, x2, y2);
      ctx.strokeStyle = color || 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    const rowYs = [10, 10 + NODE_H + V_GAP, 10 + 2 * (NODE_H + V_GAP)];

    // Find best child (max score)
    let bestChildIdx = 0;
    if (depth1Nodes.length > 0) {
      let maxScore = -Infinity;
      depth1Nodes.forEach((n, i) => {
        if ((n.score ?? -Infinity) > maxScore) { maxScore = n.score; bestChildIdx = i; }
      });
    }

    // Draw depth 0 (root)
    const rootX = xPos(0, 1);
    drawNode(tree, rootX, rowYs[0], false);

    // Draw depth 1 + connectors
    depth1Nodes.forEach((node, i) => {
      const nx = xPos(i, depth1Nodes.length);
      drawConnector(rootX, rowYs[0] + NODE_H, nx, rowYs[1], nodeColor(node.score));
      drawNode(node, nx, rowYs[1], i === bestChildIdx);
    });

    // Draw depth 2 + connectors
    let d2idx = 0;
    depth1Nodes.forEach((parent, pi) => {
      const px = xPos(pi, depth1Nodes.length);
      parent.children.forEach((child) => {
        const cx2 = xPos(d2idx, depth2Nodes.length);
        drawConnector(px, rowYs[1] + NODE_H, cx2, rowYs[2], nodeColor(child.score));
        drawNode(child, cx2, rowYs[2], false);
        d2idx++;
      });
    });
  }

  return { render };
})();

window.GamePage = GamePage;
