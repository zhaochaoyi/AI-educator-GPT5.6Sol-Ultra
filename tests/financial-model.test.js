"use strict";

const assert = require("assert");
const {
  projectPlan,
  SCENARIO_PRESETS,
} = require("../financial-model.js");

function closeTo(actual, expected, tolerance = 0.01) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

function basePlan(overrides = {}) {
  return {
    currentAge: 40,
    retirementAge: 41,
    currentIncome: 50_000,
    currentSavings: 10_000,
    monthlySavings: 500,
    currentExpenses: 30_000,
    retirementSpending: 24_000,
    includeExpense: false,
    majorExpenseAmount: 0,
    majorExpenseAge: null,
    ...overrides,
  };
}

const customAssumptions = {
  investmentReturn: 10,
  incomeGrowth: 5,
  inflation: 2,
};

// One year: return applies to starting savings; contributions arrive at year-end.
{
  const result = projectPlan(basePlan(), customAssumptions, 2026);
  closeTo(result.retirementSavings, 17_000);
  closeTo(result.firstYearRetirementSpending, 24_480);
  closeTo(result.retirementTarget, 612_000);
  closeTo(result.gapOrSurplus, -595_000);
}

// Three years: the contribution grows with income growth.
{
  const result = projectPlan(
    basePlan({ retirementAge: 43 }),
    customAssumptions,
    2026
  );
  closeTo(result.series[1].contribution, 6_000);
  closeTo(result.series[2].contribution, 6_300);
  closeTo(result.series[3].contribution, 6_615);
  closeTo(result.series[1].endingBalance, 17_000);
  closeTo(result.series[2].endingBalance, 25_000);
  closeTo(result.retirementSavings, 34_115);
  closeTo(result.firstYearRetirementSpending, 25_468.992);
}

// A future expense is inflated and deducted exactly once.
{
  const result = projectPlan(
    basePlan({
      retirementAge: 43,
      includeExpense: true,
      majorExpenseAmount: 10_000,
      majorExpenseAge: 42,
    }),
    customAssumptions,
    2026
  );
  closeTo(result.futureExpenseAmount, 10_404);
  closeTo(result.postExpenseBalance, 14_596);
  closeTo(result.retirementSavings, 22_670.6);
  assert.strictEqual(
    result.series.filter((row) => row.majorExpense > 0).length,
    1
  );
}

// Savings never become negative; an amount that cannot be funded is reported.
{
  const result = projectPlan(
    basePlan({
      currentAge: 30,
      retirementAge: 32,
      currentSavings: 1_000,
      monthlySavings: 0,
      retirementSpending: 10_000,
      includeExpense: true,
      majorExpenseAmount: 5_000,
      majorExpenseAge: 31,
    }),
    { investmentReturn: 0, incomeGrowth: 0, inflation: 0 },
    2026
  );
  closeTo(result.postExpenseBalance, 0);
  closeTo(result.unfundedExpense, 4_000);
  closeTo(result.retirementSavings, 0);
  closeTo(result.retirementTarget, 250_000);
  assert.strictEqual(result.status, "potential-shortfall");
}

// The documented workshop example and three preset comparison.
{
  const workshopPlan = basePlan({
    currentAge: 32,
    retirementAge: 65,
    currentIncome: 85_000,
    currentSavings: 100_000,
    monthlySavings: 1_500,
    currentExpenses: 55_000,
    retirementSpending: 50_000,
    includeExpense: true,
    majorExpenseAmount: 35_000,
    majorExpenseAge: 42,
  });

  const conservative = projectPlan(workshopPlan, SCENARIO_PRESETS.conservative, 2026);
  const moderate = projectPlan(workshopPlan, SCENARIO_PRESETS.moderate, 2026);
  const optimistic = projectPlan(workshopPlan, SCENARIO_PRESETS.optimistic, 2026);

  closeTo(moderate.postExpenseBalance, 402_440.6);
  closeTo(moderate.retirementSavings, 3_025_875.69);
  closeTo(moderate.firstYearRetirementSpending, 112_942.54);
  closeTo(moderate.retirementTarget, 2_823_563.58);
  closeTo(moderate.gapOrSurplus, 202_312.11);
  assert.strictEqual(moderate.status, "on-track");

  assert.ok(conservative.retirementSavings < moderate.retirementSavings);
  assert.ok(moderate.retirementSavings < optimistic.retirementSavings);
  assert.ok(conservative.retirementTarget > moderate.retirementTarget);
  assert.ok(moderate.retirementTarget > optimistic.retirementTarget);
}

console.log("All financial model tests passed.");
