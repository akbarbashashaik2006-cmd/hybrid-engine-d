// ============================================================
//  CSP Backtracking Solver — Sudoku (9×9)
//  Constraint Propagation + MRV (Minimum Remaining Values)
// ============================================================

/**
 * Check if placing `num` at (row, col) is valid.
 */
function isValid(grid, row, col, num) {
  // Row check
  for (let c = 0; c < 9; c++) {
    if (grid[row][c] === num) return false;
  }
  // Col check
  for (let r = 0; r < 9; r++) {
    if (grid[r][col] === num) return false;
  }
  // 3×3 box check
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === num) return false;
    }
  }
  return true;
}

/**
 * Find next empty cell using MRV heuristic (fewest legal values).
 */
function findNextCell(grid) {
  let bestRow = -1, bestCol = -1, bestCount = 10;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        let count = 0;
        for (let n = 1; n <= 9; n++) {
          if (isValid(grid, r, c, n)) count++;
        }
        if (count < bestCount) {
          bestCount = count;
          bestRow = r;
          bestCol = c;
        }
      }
    }
  }
  return [bestRow, bestCol];
}

/**
 * Solve Sudoku with backtracking + MRV, recording each step.
 * @param {number[][]} grid  - 9×9, 0 = empty
 * @param {object[]}   steps - accumulator for animation steps
 * @param {number}     backtracks - counter ref (use object)
 * @returns {boolean}
 */
function solve(grid, steps, stats) {
  const [r, c] = findNextCell(grid);
  if (r === -1) return true; // Solved!

  for (let num = 1; num <= 9; num++) {
    if (isValid(grid, r, c, num)) {
      grid[r][c] = num;
      steps.push({ type: 'place', row: r, col: c, val: num });

      if (solve(grid, steps, stats)) return true;

      // Backtrack
      grid[r][c] = 0;
      stats.backtracks++;
      steps.push({ type: 'backtrack', row: r, col: c, val: num });
    }
  }
  return false;
}

/**
 * Main entry: solve a copy of the grid and return result+steps.
 * @param {number[][]} inputGrid
 * @returns {{ solved: boolean, grid: number[][], steps: object[], backtracks: number, totalSteps: number }}
 */
function solveSudoku(inputGrid) {
  // Deep copy
  const grid = inputGrid.map(row => [...row]);
  const steps = [];
  const stats = { backtracks: 0 };

  const solved = solve(grid, steps, stats);
  return {
    solved,
    grid,
    steps,
    backtracks: stats.backtracks,
    totalSteps: steps.length
  };
}

/**
 * Built-in puzzle presets (difficulty: easy, medium, hard)
 */
const PUZZLES = {
  easy: [
    [5,3,0,0,7,0,0,0,0],
    [6,0,0,1,9,5,0,0,0],
    [0,9,8,0,0,0,0,6,0],
    [8,0,0,0,6,0,0,0,3],
    [4,0,0,8,0,3,0,0,1],
    [7,0,0,0,2,0,0,0,6],
    [0,6,0,0,0,0,2,8,0],
    [0,0,0,4,1,9,0,0,5],
    [0,0,0,0,8,0,0,7,9]
  ],
  medium: [
    [0,0,0,2,6,0,7,0,1],
    [6,8,0,0,7,0,0,9,0],
    [1,9,0,0,0,4,5,0,0],
    [8,2,0,1,0,0,0,4,0],
    [0,0,4,6,0,2,9,0,0],
    [0,5,0,0,0,3,0,2,8],
    [0,0,9,3,0,0,0,7,4],
    [0,4,0,0,5,0,0,3,6],
    [7,0,3,0,1,8,0,0,0]
  ],
  hard: [
    [0,0,0,0,0,0,0,1,2],
    [0,0,0,0,3,5,0,0,0],
    [0,0,0,6,0,0,0,7,0],
    [7,0,0,0,0,0,3,0,0],
    [0,0,0,4,0,0,8,0,0],
    [1,0,0,0,0,0,0,0,0],
    [0,0,0,1,2,0,0,0,0],
    [0,8,0,0,0,0,0,4,0],
    [0,5,0,0,0,0,6,0,0]
  ]
};

window.CSPModule = { solveSudoku, PUZZLES };
