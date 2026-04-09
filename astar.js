// ============================================================
//  A* Pathfinding Algorithm Module
//  Uses Manhattan distance heuristic on a 2D grid
// ============================================================

class MinHeap {
  constructor() { this.heap = []; }
  push(node) {
    this.heap.push(node);
    this._bubbleUp(this.heap.length - 1);
  }
  pop() {
    const top = this.heap[0];
    const last = this.heap.pop();
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._sinkDown(0);
    }
    return top;
  }
  get size() { return this.heap.length; }
  _bubbleUp(i) {
    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.heap[parent].f <= this.heap[i].f) break;
      [this.heap[parent], this.heap[i]] = [this.heap[i], this.heap[parent]];
      i = parent;
    }
  }
  _sinkDown(i) {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.heap[l].f < this.heap[smallest].f) smallest = l;
      if (r < n && this.heap[r].f < this.heap[smallest].f) smallest = r;
      if (smallest === i) break;
      [this.heap[smallest], this.heap[i]] = [this.heap[i], this.heap[smallest]];
      i = smallest;
    }
  }
}

function heuristic(a, b) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
}

/**
 * Run A* on a 2D grid.
 * @param {number[][]} grid  - 0 = open, 1 = wall
 * @param {number[]}   start - [row, col]
 * @param {number[]}   goal  - [row, col]
 * @returns {{ found: boolean, path: number[][], explored: number[][], steps: object[], nodesExplored: number, pathLength: number }}
 */
function runAStar(grid, start, goal) {
  const rows = grid.length;
  const cols = grid[0].length;
  const key = (r, c) => r * cols + c;

  const openSet = new MinHeap();
  const cameFrom = {};
  const gScore = {};
  const fScore = {};
  const explored = [];
  const steps = [];

  const startKey = key(start[0], start[1]);
  gScore[startKey] = 0;
  fScore[startKey] = heuristic(start, goal);
  openSet.push({ f: fScore[startKey], r: start[0], c: start[1] });

  const dirs = [[-1,0],[1,0],[0,-1],[0,1]];

  while (openSet.size > 0) {
    const { r, c } = openSet.pop();
    const ck = key(r, c);

    if (r === goal[0] && c === goal[1]) {
      // Reconstruct path
      const path = [];
      let cur = ck;
      while (cameFrom[cur] !== undefined) {
        const pr = Math.floor(cur / cols), pc = cur % cols;
        path.unshift([pr, pc]);
        cur = cameFrom[cur];
      }
      path.unshift([start[0], start[1]]);
      return {
        found: true,
        path,
        explored,
        steps,
        nodesExplored: explored.length,
        pathLength: path.length
      };
    }

    explored.push([r, c]);
    steps.push({ type: 'explore', r, c, g: gScore[ck], f: fScore[ck] || 0 });

    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc] === 1) continue;

      const nk = key(nr, nc);
      const tentativeG = (gScore[ck] || 0) + 1;
      if (gScore[nk] === undefined || tentativeG < gScore[nk]) {
        cameFrom[nk] = ck;
        gScore[nk] = tentativeG;
        const h = heuristic([nr, nc], goal);
        fScore[nk] = tentativeG + h;
        openSet.push({ f: fScore[nk], r: nr, c: nc });
        steps.push({ type: 'add', r: nr, c: nc, g: tentativeG, h, f: fScore[nk] });
      }
    }
  }

  return { found: false, path: [], explored, steps, nodesExplored: explored.length, pathLength: 0 };
}

/**
 * Generate a random maze using recursive backtracking.
 * Returns a grid where 1=wall, 0=open.
 */
function generateMaze(rows, cols) {
  // Start all walls
  const grid = Array.from({ length: rows }, () => Array(cols).fill(1));

  function carve(r, c) {
    const dirs = [[-2,0],[2,0],[0,-2],[0,2]].sort(() => Math.random() - 0.5);
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && grid[nr][nc] === 1) {
        grid[r + dr/2][c + dc/2] = 0;
        grid[nr][nc] = 0;
        carve(nr, nc);
      }
    }
  }

  // Ensure odd dimensions for clean maze
  const startR = 1, startC = 1;
  grid[startR][startC] = 0;
  carve(startR, startC);

  // Ensure start and end are open
  grid[0][1] = 0;
  grid[rows - 1][cols - 2] = 0;
  grid[rows - 2][cols - 2] = 0;

  return grid;
}

window.AStarModule = { runAStar, generateMaze };
