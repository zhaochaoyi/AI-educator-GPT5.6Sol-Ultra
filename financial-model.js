/*
 * Personal Financial Planning Scenario Planner
 * ------------------------------------------------------------
 * A deliberately small, transparent financial projection model.
 * It has no browser, network, or storage dependencies, which also
 * makes it easy to test from the command line.
 */
(function attachFinancialModel(root, factory) {
  "use strict";

  const model = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = model;
  }

  if (root) {
    root.FinancialModel = model;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createModel() {
  "use strict";

  const WITHDRAWAL_RATE = 0.04;

  const SCENARIO_PRESETS = Object.freeze({
    conservative: Object.freeze({
      label: "Conservative",
      investmentReturn: 4,
      incomeGrowth: 2,
      inflation: 3.5,
    }),
    moderate: Object.freeze({
      label: "Moderate",
      investmentReturn: 6,
      incomeGrowth: 3,
      inflation: 2.5,
    }),
    optimistic: Object.freeze({
      label: "Optimistic",
      investmentReturn: 8,
      incomeGrowth: 4,
      inflation: 2,
    }),
  });

  function assertFinite(value, name) {
    if (!Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number.`);
    }
  }

  function validateModelInputs(plan, assumptions) {
    const numericPlanFields = [
      ["currentAge", plan.currentAge],
      ["retirementAge", plan.retirementAge],
      ["currentIncome", plan.currentIncome],
      ["currentSavings", plan.currentSavings],
      ["monthlySavings", plan.monthlySavings],
      ["currentExpenses", plan.currentExpenses],
      ["retirementSpending", plan.retirementSpending],
    ];

    numericPlanFields.forEach(([name, value]) => assertFinite(value, name));
    assertFinite(assumptions.investmentReturn, "investmentReturn");
    assertFinite(assumptions.incomeGrowth, "incomeGrowth");
    assertFinite(assumptions.inflation, "inflation");

    if (!Number.isInteger(plan.currentAge) || !Number.isInteger(plan.retirementAge)) {
      throw new RangeError("Ages must be whole numbers.");
    }

    if (plan.retirementAge <= plan.currentAge) {
      throw new RangeError("Retirement age must be later than current age.");
    }

    if (
      plan.currentIncome < 0 ||
      plan.currentSavings < 0 ||
      plan.monthlySavings < 0 ||
      plan.currentExpenses < 0 ||
      plan.retirementSpending <= 0
    ) {
      throw new RangeError("Money inputs must be non-negative, and retirement spending must be positive.");
    }

    if (
      assumptions.investmentReturn <= -100 ||
      assumptions.incomeGrowth <= -100 ||
      assumptions.inflation <= -100
    ) {
      throw new RangeError("Percentage assumptions must be greater than -100%.");
    }

    if (plan.includeExpense) {
      assertFinite(plan.majorExpenseAmount, "majorExpenseAmount");
      assertFinite(plan.majorExpenseAge, "majorExpenseAge");

      if (plan.majorExpenseAmount <= 0) {
        throw new RangeError("An included major expense must be greater than zero.");
      }

      if (
        !Number.isInteger(plan.majorExpenseAge) ||
        plan.majorExpenseAge <= plan.currentAge ||
        plan.majorExpenseAge > plan.retirementAge
      ) {
        throw new RangeError("The major expense must occur after the current age and no later than retirement.");
      }
    }
  }

  function projectPlan(plan, assumptions, baseYear) {
    validateModelInputs(plan, assumptions);

    const projectionStartYear = Number.isInteger(baseYear)
      ? baseYear
      : new Date().getFullYear();
    const yearsToRetirement = plan.retirementAge - plan.currentAge;
    const returnRate = assumptions.investmentReturn / 100;
    const incomeGrowthRate = assumptions.incomeGrowth / 100;
    const inflationRate = assumptions.inflation / 100;
    const series = [];

    let balance = plan.currentSavings;
    let postExpenseBalance = null;
    let futureExpenseAmount = null;
    let unfundedExpense = 0;
    let firstCashFlowGap = null;

    series.push({
      yearIndex: 0,
      calendarYear: projectionStartYear,
      age: plan.currentAge,
      startingBalance: balance,
      income: plan.currentIncome,
      expenses: plan.currentExpenses,
      contribution: 0,
      investmentGrowth: 0,
      majorExpense: 0,
      unfundedExpense: 0,
      cashFlowCushion: plan.currentIncome - plan.currentExpenses - plan.monthlySavings * 12,
      endingBalance: balance,
    });

    for (let yearIndex = 1; yearIndex <= yearsToRetirement; yearIndex += 1) {
      const age = plan.currentAge + yearIndex;
      const income = plan.currentIncome * Math.pow(1 + incomeGrowthRate, yearIndex - 1);
      const expenses = plan.currentExpenses * Math.pow(1 + inflationRate, yearIndex - 1);
      const contribution =
        plan.monthlySavings * 12 * Math.pow(1 + incomeGrowthRate, yearIndex - 1);
      const cashFlowCushion = income - expenses - contribution;
      const startingBalance = balance;
      const investmentGrowth = startingBalance * returnRate;
      const balanceBeforeExpense = startingBalance + investmentGrowth + contribution;
      let majorExpense = 0;
      let unfundedThisYear = 0;

      if (firstCashFlowGap === null && cashFlowCushion < 0) {
        firstCashFlowGap = {
          age,
          calendarYear: projectionStartYear + yearIndex,
          amount: Math.abs(cashFlowCushion),
        };
      }

      if (plan.includeExpense && age === plan.majorExpenseAge) {
        majorExpense =
          plan.majorExpenseAmount * Math.pow(1 + inflationRate, yearIndex);
        futureExpenseAmount = majorExpense;
        unfundedThisYear = Math.max(0, majorExpense - balanceBeforeExpense);
        unfundedExpense += unfundedThisYear;
        balance = Math.max(0, balanceBeforeExpense - majorExpense);
        postExpenseBalance = balance;
      } else {
        balance = balanceBeforeExpense;
      }

      const valuesToCheck = [
        income,
        expenses,
        contribution,
        investmentGrowth,
        majorExpense,
        balance,
      ];

      if (valuesToCheck.some((value) => !Number.isFinite(value))) {
        throw new RangeError("The projection became too large to calculate safely. Try smaller inputs.");
      }

      series.push({
        yearIndex,
        calendarYear: projectionStartYear + yearIndex,
        age,
        startingBalance,
        income,
        expenses,
        contribution,
        investmentGrowth,
        majorExpense,
        unfundedExpense: unfundedThisYear,
        cashFlowCushion,
        endingBalance: balance,
      });
    }

    const firstYearRetirementSpending =
      plan.retirementSpending * Math.pow(1 + inflationRate, yearsToRetirement);
    const retirementTarget = firstYearRetirementSpending / WITHDRAWAL_RATE;
    const gapOrSurplus = balance - retirementTarget;
    const fundingRatio = retirementTarget > 0 ? balance / retirementTarget : 0;

    let status = "potential-shortfall";
    if (gapOrSurplus >= 0 && unfundedExpense === 0) {
      status = "on-track";
    } else if (
      unfundedExpense === 0 &&
      retirementTarget > 0 &&
      gapOrSurplus >= -retirementTarget * 0.1
    ) {
      status = "close";
    }

    return {
      assumptions: { ...assumptions },
      yearsToRetirement,
      retirementSavings: balance,
      postExpenseBalance,
      futureExpenseAmount,
      unfundedExpense,
      firstYearRetirementSpending,
      retirementTarget,
      gapOrSurplus,
      fundingRatio,
      status,
      firstCashFlowGap,
      series,
    };
  }

  return Object.freeze({
    WITHDRAWAL_RATE,
    SCENARIO_PRESETS,
    projectPlan,
  });
});
