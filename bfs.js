// ============================================================
//  BFS — Breadth-First Search Module
//  Used in the A* vs BFS Race page
// ============================================================

/**
 * Run BFS on a 2D grid.
 * @param {number[][]} grid  - 0 = open, 1 = wall
 * @param {number[]}   start - [row, col]
 * @param {number[]}   goal  - [row, col]
 * @returns {{ found, path, explored, nodesExplored, pathLength }}
 */
function runBFS(grid, start, goal) {
  const rows = grid.length;
  const cols = grid[0].length;
  const key = (r, c) => r * cols + c;

  const queue = [[start[0], start[1]]];
  const visited = new Set([key(start[0], start[1])]);
  const parent = {};
  const explored = [];

  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    explored.push([r, c]);

    if (r === goal[0] && c === goal[1]) {
      // Reconstruct path
      const path = [];
      let cur = key(r, c);
      while (cur !== undefined) {
        const pr = Math.floor(cur / cols), pc = cur % cols;
        path.unshift([pr, pc]);
        cur = parent[cur];
      }
      return { found: true, path, explored, nodesExplored: explored.length, pathLength: path.length };
    }

    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc] === 1) continue;
      const nk = key(nr, nc);
      if (!visited.has(nk)) {
        visited.add(nk);
        parent[nk] = key(r, c);
        queue.push([nr, nc]);
      }
    }
  }

  return { found: false, path: [], explored, nodesExplored: explored.length, pathLength: 0 };
}

window.BFSModule = { runBFS };
