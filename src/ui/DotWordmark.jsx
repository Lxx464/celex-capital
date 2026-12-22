/**
 * "CELEX" on a 5-row dot board, the footer's sign-off. The dots grow from
 * left to right and end in the X, which is the nine-dot signet at its
 * original proportions (public/celex-mark.svg). Drawn once; nothing runs
 * while the page idles or scrolls. With a mouse, a dot lights up under the
 * pointer and fades out again, in CSS only (05-footer.css). The brand name
 * stands right below, so aria-hidden.
 */
const LETTERS = {
  C: ['.####', '#....', '#....', '#....', '.####'],
  E: ['#####', '#....', '####.', '#....', '#####'],
  L: ['#....', '#....', '#....', '#....', '#####'],
  X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
};
const GAP = '..';
const PITCH = 20;
const SMALLEST = 2.8;   // first column of the C
const LARGEST = 8;      // last column before the X
const SIGNET = PITCH / 2;

const rows = [0, 1, 2, 3, 4].map(y => [...'CELEX'].map(letter => LETTERS[letter][y]).join(GAP));
const columns = rows[0].length;
const signetStart = columns - 5;

const DOTS = rows.flatMap((row, y) => [...row].map((cell, x) => {
  const growth = Math.min(1, x / (signetStart - GAP.length - 1));
  const dot = { key: `${x}-${y}`, cx: (x + 0.5) * PITCH, cy: (y + 0.5) * PITCH };
  if (cell !== '#') return { ...dot, r: 1.2, part: 'board' };
  if (x >= signetStart) return { ...dot, r: SIGNET, part: 'signet' };
  return { ...dot, r: +(SMALLEST + (LARGEST - SMALLEST) * growth).toFixed(2), part: 'word', opacity: +(0.45 + 0.3 * growth).toFixed(2) };
}));

// Cropped on the left to the first dot, so the C lines up with the text above.
const LEFT = PITCH / 2 - SMALLEST;
const VIEW_BOX = `${LEFT} 0 ${columns * PITCH - LEFT} ${5 * PITCH}`;

export default function DotWordmark({ className }) {
  return (
    <svg className={className} viewBox={VIEW_BOX} aria-hidden="true" focusable="false">
      {DOTS.map(({ key, part, opacity, ...circle }) => (
        <circle key={key} {...circle} fillOpacity={opacity} className={`${className}-dot ${className}-${part}`} />
      ))}
    </svg>
  );
}
