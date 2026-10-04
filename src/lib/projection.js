/** Effective annual growth/fee assumptions, paid at monthly intervals. EUR base. */
export function projectScenario({ initial, monthly, growth, dividendYield, years, reinvest, fees = 0, inflation = 0 }) {
  let value = initial, invested = initial, dividends = 0, feeTotal = 0;
  const growthMonthly = (1 + growth / 100) ** (1 / 12) - 1;
  const feeMonthly = 1 - (1 - fees / 100) ** (1 / 12);
  const points = [{ year: 0, wealth: value, realWealth: value, contributions: invested }];
  for (let year = 1; year <= years; year++) {
    for (let month = 0; month < 12; month++) {
      invested += monthly;
      value = (value + monthly) * (1 + growthMonthly);
      const fee = value * feeMonthly;
      feeTotal += fee;
      value -= fee;
      const payout = value * dividendYield / 1200;
      dividends += payout;
      if (reinvest) value += payout;
    }
    points.push({ year, wealth: value, realWealth: value / (1 + inflation / 100) ** year, contributions: invested });
  }
  return { points, finalWealth: value, realWealth: points.at(-1).realWealth, finalContributions: invested, finalDividends: dividends, feesPaid: feeTotal };
}

export function buildScenarios(options) {
  return [['conservative', -3], ['base', 0], ['optimistic', 3]].map(([id, delta]) => ({ id, growth: Math.max(-50, options.growth + delta), ...projectScenario({ ...options, growth: Math.max(-50, options.growth + delta) }) }));
}
