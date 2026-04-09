// ============================================================
//  Minimax Algorithm with Alpha-Beta Pruning
//  For Tic-Tac-Toe: AI = 'O', Human = 'X'
// ============================================================

let nodesExplored = 0;

function checkWinner(board) {
  const wins = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];
  for (const [a,b,c] of wins) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line: [a,b,c] };
    }
  }
  if (board.every(cell => cell !== null)) return { winner: 'draw', line: [] };
  return null;
}

function score(board, depth) {
  const result = checkWinner(board);
  if (!result) return null;
  if (result.winner === 'O') return 10 - depth;
  if (result.winner === 'X') return depth - 10;
  return 0;
}

function minimax(board, depth, isMaximizing, alpha, beta) {
  nodesExplored++;
  const s = score(board, depth);
  if (s !== null) return s;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'O';
        best = Math.max(best, minimax(board, depth + 1, false, alpha, beta));
        board[i] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'X';
        best = Math.min(best, minimax(board, depth + 1, true, alpha, beta));
        board[i] = null;
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  }
}

/**
 * Get the best move for the AI ('O').
 * @param {Array} board - Array of 9: null | 'X' | 'O'
 * @returns {{ bestMove: number, score: number, nodesExplored: number, reasoning: string }}
 */
function getBestMove(board) {
  nodesExplored = 0;
  let bestScore = -Infinity;
  let bestMove = -1;
  const moveScores = [];

  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = 'O';
      const s = minimax(board, 0, false, -Infinity, Infinity);
      board[i] = null;
      moveScores.push({ index: i, score: s });
      if (s > bestScore) {
        bestScore = s;
        bestMove = i;
      }
    }
  }

  // Build reasoning
  let reasoning = '';
  if (bestScore > 0) reasoning = 'AI found a winning move — taking it immediately.';
  else if (bestScore === 0) reasoning = 'No winning move exists — AI chose the best draw move to avoid losing.';
  else reasoning = 'All moves lead to a loss — AI chose the move that delays defeat longest.';

  return { bestMove, score: bestScore, nodesExplored, reasoning, moveScores };
}


/**
 * Check if there's a winner or draw.
 */
function getGameResult(board) {
  return checkWinner(board);
}

/**
 * Build tree for visualization (limited depth to keep it readable).
 * Returns a node: { board, player, score, move, children[] }
 */
function buildTreeNode(board, depth, isMaximizing, maxDepth) {
  const s = score(board, depth);
  const node = {
    board: [...board],
    player: isMaximizing ? 'O' : 'X',
    score: s,
    children: []
  };

  if (s !== null || depth >= maxDepth) return node;

  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = isMaximizing ? 'O' : 'X';
      const child = buildTreeNode(board, depth + 1, !isMaximizing, maxDepth);
      child.move = i;
      node.children.push(child);
      board[i] = null;
    }
  }

  // Set score from children
  if (node.children.length > 0) {
    const scores = node.children.map(c => c.score).filter(s => s !== null);
    if (scores.length > 0) {
      node.score = isMaximizing ? Math.max(...scores) : Math.min(...scores);
    }
  }

  return node;
}

function getTreeForMove(board, maxDepth = 2) {
  return buildTreeNode([...board], 0, true, maxDepth);
}

window.MinimaxModule = { getBestMove, getGameResult, getTreeForMove };
