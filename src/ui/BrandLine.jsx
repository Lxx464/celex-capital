// The hairline above the start page footer's legal row, which spells CELEX
// along its way: four small letters and the nine-dot mark for the X, held
// apart by the line itself. Decoration only; styles in 05-footer.css.

import { Fragment } from 'react';

const DOTS = [[0, 0], [4, 0], [1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [0, 4], [4, 4]];

export default function BrandLine() {
  return (
    <div className="cx-brandline" aria-hidden="true">
      {[...'CELE'].map((letter, i) => (
        <Fragment key={i}>
          <span className="cx-brandline__letter">{letter}</span>
          <span className="cx-brandline__rule" />
        </Fragment>
      ))}
      <svg className="cx-brandline__mark" viewBox="0 0 20 20" focusable="false">
        {DOTS.map(([column, row]) => <circle key={`${column}${row}`} cx={1.8 + column * 4.1} cy={1.8 + row * 4.1} r="1.75" />)}
      </svg>
    </div>
  );
}
