/**
 * "CELEX" on a 5-row dot board, the footer's sign-off. The closing X is the
 * nine-dot signet itself (public/celex-mark.svg: same cells, same order),
 * so the word ends in the logo. Plain static SVG; the brand name stands
 * right below it, so aria-hidden.
 */
const LETTERS = {
  C: ['.####', '#....', '#....', '#....', '.####'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
};
const GAP = '..';
const PITCH = 20;
const RADIUS = 5;

const rows = [0, 1, 2, 3, 4].map(y => [...'CELEX'].map(letter => LETTERS[letter][y]).join(GAP));
const columns = rows[0].length;
const signetStart = columns - 5;

/** One path with a circle for every cell the test accepts; edge dots touch the view box. */
function dots(test) {
  let d = '';
  rows.forEach((row, y) => [...row].forEach((cell, x) => {
    if (test(cell === '#', x)) d += `M${x * PITCH} ${y * PITCH + RADIUS}a${RADIUS} ${RADIUS} 0 1 0 ${2 * RADIUS} 0a${RADIUS} ${RADIUS} 0 1 0 ${-2 * RADIUS} 0`;
  }));
  return d;
}

const BOARD = dots(lit => !lit);
const WORD = dots((lit, x) => lit && x < signetStart);
const SIGNET = dots((lit, x) => lit && x >= signetStart);
const VIEW_BOX = `0 0 ${(columns - 1) * PITCH + 2 * RADIUS} ${4 * PITCH + 2 * RADIUS}`;

export default function DotWordmark({ className }) {
  return (
    <svg className={className} viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      <path className={`${className}-board`} d={BOARD} />
      <path className={`${className}-word`} d={WORD} />
      <path className={`${className}-signet`} d={SIGNET} />
    </svg>
  );
}
