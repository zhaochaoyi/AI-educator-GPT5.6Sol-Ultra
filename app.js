/*
 * Personal Financial Planning Scenario Planner
 * ------------------------------------------------------------
 * Controls the page interface. This file intentionally uses only
 * browser features—no framework, API, analytics, or browser storage.
 */
(function initializePlanner() {
  "use strict";

  const model = window.FinancialModel;

  if (!model) {
    const results = document.getElementById("results");
    if (results) {
      results.textContent = "The planner could not load. Please refresh the page.";
    }
    return;
  }

  const SCENARIO_KEYS = ["conservative", "moderate", "optimistic"];
  const CURRENT_YEAR = new Date().getFullYear();

  const DEFAULT_PLAN = Object.freeze({
    currentAge: 35,
    retirementAge: 67,
    currentIncome: 75_000,
    currentSavings: 50_000,
    monthlySavings: 900,
    currentExpenses: 52_000,
    retirementSpending: 45_000,
    includeExpense: false,
    expenseDescription: "",
    majorExpenseAmount: 25_000,
    expenseTimingMode: "age",
    expenseWhen: 45,
  });

  const WORKSHOP_EXAMPLE = Object.freeze({
    currentAge: 32,
    retirementAge: 65,
    currentIncome: 85_000,
    currentSavings: 100_000,
    monthlySavings: 1_500,
    currentExpenses: 55_000,
    retirementSpending: 50_000,
    includeExpense: true,
    expenseDescription: "Education",
    majorExpenseAmount: 35_000,
    expenseTimingMode: "age",
    expenseWhen: 42,
  });

  const moneyFormatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

  const numberFormatter = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  });

  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const elements = {
    form: document.getElementById("planner-form"),
    validationSummary: document.getElementById("validation-summary"),
    validationList: document.getElementById("validation-list"),
    resultsContent: document.getElementById("results-content"),
    invalidResults: document.getElementById("invalid-results"),
    announcement: document.getElementById("app-announcement"),
    includeExpense: document.getElementById("include-expense"),
    expenseFields: document.getElementById("expense-fields"),
    timingMode: document.getElementById("expense-timing-mode"),
    expenseWhen: document.getElementById("expense-when"),
    expenseWhenLabel: document.getElementById("expense-when-label"),
    expenseWhenHelp: document.getElementById("expense-when-help"),
    investmentReturn: document.getElementById("investment-return"),
    incomeGrowth: document.getElementById("income-growth"),
    inflation: document.getElementById("inflation"),
    editingScenarioName: document.getElementById("editing-scenario-name"),
    chart: document.getElementById("projection-chart"),
    chartSummary: document.getElementById("chart-summary"),
    projectionTableBody: document.getElementById("projection-table-body"),
    comparisonTableBody: document.getElementById("comparison-table-body"),
    advisories: document.getElementById("advisories"),
    printMeta: document.getElementById("print-meta"),
  };

  let selectedScenario = "moderate";
  let scenarioAssumptions = clonePresetAssumptions();
  let lastTimingMode = "age";
  let renderTimer = null;

  function clonePresetAssumptions() {
    return SCENARIO_KEYS.reduce((copy, key) => {
      copy[key] = {
        investmentReturn: model.SCENARIO_PRESETS[key].investmentReturn,
        incomeGrowth: model.SCENARIO_PRESETS[key].incomeGrowth,
        inflation: model.SCENARIO_PRESETS[key].inflation,
      };
      return copy;
    }, {});
  }

  function getNumber(id) {
    const input = document.getElementById(id);
    if (!input || input.value.trim() === "") {
      return Number.NaN;
    }
    return Number(input.value);
  }

  function formatMoney(value) {
    return moneyFormatter.format(Math.round(value));
  }

  function formatSignedMoney(value) {
    if (value > 0) {
      return `+${formatMoney(value)}`;
    }
    return formatMoney(value);
  }

  function formatPercent(value) {
    return `${new Intl.NumberFormat("en-US", {
      maximumFractionDigits: 1,
    }).format(value)}%`;
  }

  function formatCompactMoney(value) {
    const absolute = Math.abs(value);
    if (absolute >= 1_000_000_000) {
      return `$${(value / 1_000_000_000).toFixed(absolute >= 10_000_000_000 ? 0 : 1)}B`;
    }
    if (absolute >= 1_000_000) {
      return `$${(value / 1_000_000).toFixed(absolute >= 10_000_000 ? 0 : 1)}M`;
    }
    if (absolute >= 1_000) {
      return `$${(value / 1_000).toFixed(absolute >= 10_000 ? 0 : 1)}K`;
    }
    return `$${Math.round(value)}`;
  }

  function isCustomized(key) {
    const current = scenarioAssumptions[key];
    const preset = model.SCENARIO_PRESETS[key];
    return ["investmentReturn", "incomeGrowth", "inflation"].some(
      (property) => Math.abs(current[property] - preset[property]) > 0.0001
    );
  }

  function assumptionsInAllowedRange(assumptions) {
    return (
      Number.isFinite(assumptions.investmentReturn) &&
      assumptions.investmentReturn >= -20 &&
      assumptions.investmentReturn <= 20 &&
      Number.isFinite(assumptions.incomeGrowth) &&
      assumptions.incomeGrowth >= -10 &&
      assumptions.incomeGrowth <= 15 &&
      Number.isFinite(assumptions.inflation) &&
      assumptions.inflation >= -5 &&
      assumptions.inflation <= 15
    );
  }

  function readAssumptionFields() {
    return {
      investmentReturn: getNumber("investment-return"),
      incomeGrowth: getNumber("income-growth"),
      inflation: getNumber("inflation"),
    };
  }

  function syncSelectedAssumptionsFromFields() {
    const assumptions = readAssumptionFields();
    if (assumptionsInAllowedRange(assumptions)) {
      scenarioAssumptions[selectedScenario] = assumptions;
      return true;
    }
    return false;
  }

  function loadAssumptionFields() {
    const assumptions = scenarioAssumptions[selectedScenario];
    elements.investmentReturn.value = assumptions.investmentReturn;
    elements.incomeGrowth.value = assumptions.incomeGrowth;
    elements.inflation.value = assumptions.inflation;
    elements.editingScenarioName.textContent = model.SCENARIO_PRESETS[selectedScenario].label;
  }

  function renderScenarioCards() {
    SCENARIO_KEYS.forEach((key) => {
      const assumptions = scenarioAssumptions[key];
      const summary = document.getElementById(`${key}-summary`);
      const badge = document.getElementById(`${key}-custom`);
      const radio = document.getElementById(`scenario-${key}`);
      const custom = isCustomized(key);

      summary.textContent = `${formatPercent(assumptions.investmentReturn)} return · ${formatPercent(
        assumptions.incomeGrowth
      )} growth · ${formatPercent(assumptions.inflation)} inflation`;
      badge.hidden = !custom;
      radio.checked = key === selectedScenario;
    });
  }

  function setExpenseFieldsEnabled() {
    const enabled = elements.includeExpense.checked;
    elements.expenseFields.hidden = !enabled;
    elements.expenseFields.querySelectorAll("input, select").forEach((control) => {
      control.disabled = !enabled;
    });
    updateExpenseTimingBounds();
  }

  function updateExpenseTimingBounds() {
    const currentAge = getNumber("current-age");
    const retirementAge = getNumber("retirement-age");
    const mode = elements.timingMode.value;

    if (mode === "year") {
      elements.expenseWhenLabel.textContent = "Calendar year when it occurs";
      elements.expenseWhenHelp.textContent =
        "Must be a future year no later than your planned retirement year.";
      if (Number.isFinite(currentAge) && Number.isFinite(retirementAge)) {
        elements.expenseWhen.min = CURRENT_YEAR + 1;
        elements.expenseWhen.max = CURRENT_YEAR + (retirementAge - currentAge);
      }
    } else {
      elements.expenseWhenLabel.textContent = "Age when it occurs";
      elements.expenseWhenHelp.textContent =
        "Must be after your current age and no later than retirement.";
      if (Number.isFinite(currentAge) && Number.isFinite(retirementAge)) {
        elements.expenseWhen.min = currentAge + 1;
        elements.expenseWhen.max = retirementAge;
      }
    }
  }

  function convertExpenseTiming(newMode) {
    const currentAge = getNumber("current-age");
    const currentValue = getNumber("expense-when");

    if (Number.isFinite(currentAge) && Number.isFinite(currentValue)) {
      if (lastTimingMode === "age" && newMode === "year") {
        elements.expenseWhen.value = CURRENT_YEAR + (currentValue - currentAge);
      } else if (lastTimingMode === "year" && newMode === "age") {
        elements.expenseWhen.value = currentAge + (currentValue - CURRENT_YEAR);
      }
    }

    lastTimingMode = newMode;
    updateExpenseTimingBounds();
  }

  function applyPlanToForm(plan) {
    document.getElementById("current-age").value = plan.currentAge;
    document.getElementById("retirement-age").value = plan.retirementAge;
    document.getElementById("current-income").value = plan.currentIncome;
    document.getElementById("current-savings").value = plan.currentSavings;
    document.getElementById("monthly-savings").value = plan.monthlySavings;
    document.getElementById("current-expenses").value = plan.currentExpenses;
    document.getElementById("retirement-spending").value = plan.retirementSpending;
    elements.includeExpense.checked = plan.includeExpense;
    document.getElementById("expense-description").value = plan.expenseDescription;
    document.getElementById("major-expense-amount").value = plan.majorExpenseAmount;
    elements.timingMode.value = plan.expenseTimingMode;
    elements.expenseWhen.value = plan.expenseWhen;
    lastTimingMode = plan.expenseTimingMode;
    setExpenseFieldsEnabled();
  }

  function setFieldError(id, message) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    if (!input || !error) {
      return;
    }

    if (message) {
      input.setAttribute("aria-invalid", "true");
      error.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
    }
  }

  function addError(errors, id, label, message) {
    errors.push({ id, label, message });
    setFieldError(id, message);
  }

  function validateAndRead() {
    const errorFieldIds = [
      "current-age",
      "retirement-age",
      "current-income",
      "current-savings",
      "monthly-savings",
      "current-expenses",
      "retirement-spending",
      "investment-return",
      "income-growth",
      "inflation",
      "major-expense-amount",
      "expense-when",
    ];
    errorFieldIds.forEach((id) => setFieldError(id, ""));

    const errors = [];
    const values = {
      currentAge: getNumber("current-age"),
      retirementAge: getNumber("retirement-age"),
      currentIncome: getNumber("current-income"),
      currentSavings: getNumber("current-savings"),
      monthlySavings: getNumber("monthly-savings"),
      currentExpenses: getNumber("current-expenses"),
      retirementSpending: getNumber("retirement-spending"),
      investmentReturn: getNumber("investment-return"),
      incomeGrowth: getNumber("income-growth"),
      inflation: getNumber("inflation"),
      majorExpenseAmount: getNumber("major-expense-amount"),
      expenseWhen: getNumber("expense-when"),
    };

    if (!Number.isInteger(values.currentAge) || values.currentAge < 18 || values.currentAge > 89) {
      addError(errors, "current-age", "Current age", "Enter a whole number from 18 to 89.");
    }

    if (
      !Number.isInteger(values.retirementAge) ||
      values.retirementAge < 19 ||
      values.retirementAge > 100
    ) {
      addError(
        errors,
        "retirement-age",
        "Planned retirement age",
        "Enter a whole number from 19 to 100."
      );
    } else if (
      Number.isInteger(values.currentAge) &&
      values.retirementAge <= values.currentAge
    ) {
      addError(
        errors,
        "retirement-age",
        "Planned retirement age",
        "Retirement age must be later than current age."
      );
    }

    const nonNegativeMoneyFields = [
      ["current-income", "Current annual income", values.currentIncome],
      ["current-savings", "Current savings", values.currentSavings],
      ["monthly-savings", "Monthly savings contribution", values.monthlySavings],
      ["current-expenses", "Current annual expenses", values.currentExpenses],
    ];

    nonNegativeMoneyFields.forEach(([id, label, value]) => {
      if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000) {
        addError(errors, id, label, "Enter an amount from $0 to $1,000,000,000.");
      }
    });

    if (
      !Number.isFinite(values.retirementSpending) ||
      values.retirementSpending <= 0 ||
      values.retirementSpending > 1_000_000_000
    ) {
      addError(
        errors,
        "retirement-spending",
        "Expected retirement spending",
        "Enter an amount greater than $0 and no more than $1,000,000,000."
      );
    }

    const rateFields = [
      ["investment-return", "Annual investment return", values.investmentReturn, -20, 20],
      ["income-growth", "Annual income growth", values.incomeGrowth, -10, 15],
      ["inflation", "Inflation rate", values.inflation, -5, 15],
    ];

    rateFields.forEach(([id, label, value, minimum, maximum]) => {
      if (!Number.isFinite(value) || value < minimum || value > maximum) {
        addError(
          errors,
          id,
          label,
          `Enter a rate from ${minimum}% to ${maximum}%.`
        );
      }
    });

    let majorExpenseAge = null;
    if (elements.includeExpense.checked) {
      if (
        !Number.isFinite(values.majorExpenseAmount) ||
        values.majorExpenseAmount <= 0 ||
        values.majorExpenseAmount > 1_000_000_000
      ) {
        addError(
          errors,
          "major-expense-amount",
          "Major expense amount",
          "Enter an amount greater than $0 and no more than $1,000,000,000."
        );
      }

      if (elements.timingMode.value === "year") {
        const lastProjectionYear =
          Number.isFinite(values.currentAge) && Number.isFinite(values.retirementAge)
            ? CURRENT_YEAR + (values.retirementAge - values.currentAge)
            : CURRENT_YEAR;
        if (
          !Number.isInteger(values.expenseWhen) ||
          values.expenseWhen <= CURRENT_YEAR ||
          values.expenseWhen > lastProjectionYear
        ) {
          addError(
            errors,
            "expense-when",
            "Calendar year of major expense",
            `Enter a whole year from ${CURRENT_YEAR + 1} to ${lastProjectionYear}.`
          );
        } else {
          majorExpenseAge = values.currentAge + (values.expenseWhen - CURRENT_YEAR);
        }
      } else if (
        !Number.isInteger(values.expenseWhen) ||
        values.expenseWhen <= values.currentAge ||
        values.expenseWhen > values.retirementAge
      ) {
        addError(
          errors,
          "expense-when",
          "Age of major expense",
          "Enter a whole age after your current age and no later than retirement."
        );
      } else {
        majorExpenseAge = values.expenseWhen;
      }
    }

    const plan = {
      currentAge: values.currentAge,
      retirementAge: values.retirementAge,
      currentIncome: values.currentIncome,
      currentSavings: values.currentSavings,
      monthlySavings: values.monthlySavings,
      currentExpenses: values.currentExpenses,
      retirementSpending: values.retirementSpending,
      includeExpense: elements.includeExpense.checked,
      expenseDescription:
        document.getElementById("expense-description").value.trim() || "Major expense",
      majorExpenseAmount: elements.includeExpense.checked ? values.majorExpenseAmount : 0,
      majorExpenseAge,
    };

    const assumptions = {
      investmentReturn: values.investmentReturn,
      incomeGrowth: values.incomeGrowth,
      inflation: values.inflation,
    };

    renderValidationSummary(errors);
    return { valid: errors.length === 0, errors, plan, assumptions };
  }

  function renderValidationSummary(errors) {
    elements.validationList.replaceChildren();
    elements.validationSummary.hidden = errors.length === 0;

    errors.forEach((error) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = `#${error.id}`;
      link.textContent = `${error.label}: ${error.message}`;
      item.appendChild(link);
      elements.validationList.appendChild(item);
    });
  }

  function showInvalidResults() {
    elements.resultsContent.hidden = true;
    elements.invalidResults.hidden = false;
  }

  function showValidResults() {
    elements.resultsContent.hidden = false;
    elements.invalidResults.hidden = true;
  }

  function statusDetails(result) {
    if (result.status === "on-track") {
      return {
        title: "Appears on track",
        icon: "✓",
        comparisonLabel: "On track",
        explanation:
          "Projected savings meet the illustrative 25× first-year spending target.",
      };
    }

    if (result.status === "close") {
      return {
        title: "Close to the target",
        icon: "≈",
        comparisonLabel: "Close",
        explanation:
          "Projected savings are within 10% of the illustrative target, so small changes may matter.",
      };
    }

    if (result.unfundedExpense > 0) {
      return {
        title: "Potential shortfall",
        icon: "!",
        comparisonLabel: "Potential gap",
        explanation:
          "The projection falls below the retirement target and cannot fully fund the selected future expense.",
      };
    }

    return {
      title: "Potential shortfall",
      icon: "!",
      comparisonLabel: "Potential gap",
      explanation:
        "Projected savings are below the illustrative 25× first-year spending target.",
    };
  }

  function renderResults(plan, resultsByScenario) {
    const result = resultsByScenario[selectedScenario];
    const preset = model.SCENARIO_PRESETS[selectedScenario];
    const custom = isCustomized(selectedScenario);
    const status = statusDetails(result);

    document.getElementById("result-scenario-name").textContent = preset.label;
    document.getElementById("result-custom-label").textContent = custom ? "· Customized" : "";
    document.getElementById("result-return").textContent = formatPercent(
      result.assumptions.investmentReturn
    );
    document.getElementById("result-growth").textContent = formatPercent(
      result.assumptions.incomeGrowth
    );
    document.getElementById("result-inflation").textContent = formatPercent(
      result.assumptions.inflation
    );

    const statusBanner = document.getElementById("status-banner");
    statusBanner.dataset.status = result.status;
    document.getElementById("status-icon").textContent = status.icon;
    document.getElementById("status-title").textContent = status.title;
    document.getElementById("status-explanation").textContent = status.explanation;

    const fundingPercent = Math.max(0, result.fundingRatio * 100);
    document.getElementById("funding-percent").textContent = `${numberFormatter.format(
      Math.round(fundingPercent)
    )}%`;
    const meter = document.getElementById("funding-meter");
    meter.value = Math.min(100, fundingPercent);
    meter.textContent = `${Math.round(fundingPercent)}%`;

    document.getElementById("retirement-savings").textContent = formatMoney(
      result.retirementSavings
    );
    document.getElementById(
      "retirement-savings-note"
    ).textContent = `At age ${plan.retirementAge} · future dollars`;
    document.getElementById("first-year-spending").textContent = formatMoney(
      result.firstYearRetirementSpending
    );

    const postExpenseSavings = document.getElementById("post-expense-savings");
    const postExpenseNote = document.getElementById("post-expense-note");
    if (plan.includeExpense) {
      postExpenseSavings.textContent = formatMoney(result.postExpenseBalance);
      postExpenseNote.textContent = `${plan.expenseDescription} at age ${plan.majorExpenseAge} · ${formatMoney(
        result.futureExpenseAmount
      )} future cost`;
    } else {
      postExpenseSavings.textContent = "—";
      postExpenseNote.textContent = "No major expense included";
    }

    const gapCard = document.getElementById("gap-card");
    const hasSurplus = result.gapOrSurplus >= 0;
    gapCard.dataset.gap = hasSurplus ? "surplus" : "gap";
    document.getElementById("gap-title").textContent = hasSurplus
      ? "Estimated surplus"
      : "Estimated gap";
    document.getElementById("gap-surplus").textContent = formatMoney(
      Math.abs(result.gapOrSurplus)
    );
    document.getElementById("target-note").textContent = `Compared with a ${formatMoney(
      result.retirementTarget
    )} target`;

    elements.printMeta.textContent = `Calculated ${dateFormatter.format(
      new Date()
    )} · ${preset.label}${custom ? " (Customized)" : ""} scenario`;

    renderAdvisories(plan, result);
    renderChart(plan, resultsByScenario);
    renderProjectionTable(plan, result);
    renderComparisonTable(resultsByScenario);
  }

  function renderAdvisories(plan, result) {
    elements.advisories.replaceChildren();

    if (result.unfundedExpense > 0) {
      const note = createAdvisory(
        "Expense funding note",
        `${formatMoney(result.unfundedExpense)} of the inflation-adjusted ${
          plan.expenseDescription
        } is not covered by projected savings. This model does not assume borrowing.`
      );
      elements.advisories.appendChild(note);
    }

    if (result.firstCashFlowGap) {
      const note = createAdvisory(
        "Cash-flow check",
        `At age ${result.firstCashFlowGap.age}, the planned contribution is about ${formatMoney(
          result.firstCashFlowGap.amount
        )} more than projected income minus expenses. The projection still uses the contribution you entered.`
      );
      elements.advisories.appendChild(note);
    }
  }

  function createAdvisory(title, text) {
    const note = document.createElement("div");
    note.className = "advisory";
    note.setAttribute("role", "note");

    const icon = document.createElement("span");
    icon.className = "advisory-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "!";

    const copy = document.createElement("span");
    const heading = document.createElement("strong");
    heading.textContent = `${title}: `;
    copy.append(heading, document.createTextNode(text));
    note.append(icon, copy);
    return note;
  }

  function niceCeiling(value) {
    if (!Number.isFinite(value) || value <= 0) {
      return 1;
    }
    const exponent = Math.floor(Math.log10(value));
    const magnitude = Math.pow(10, exponent);
    const normalized = value / magnitude;
    let niceNormalized = 10;
    if (normalized <= 1) niceNormalized = 1;
    else if (normalized <= 2) niceNormalized = 2;
    else if (normalized <= 5) niceNormalized = 5;
    return niceNormalized * magnitude;
  }

  function svgElement(name, attributes = {}, text = "") {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, String(value));
    });
    if (text) {
      element.textContent = text;
    }
    return element;
  }

  function renderChart(plan, resultsByScenario) {
    const width = 820;
    const height = 360;
    const margin = { top: 25, right: 24, bottom: 50, left: 72 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const selectedResult = resultsByScenario[selectedScenario];
    const lastIndex = selectedResult.series.length - 1;
    const maximumBalance = Math.max(
      0,
      ...SCENARIO_KEYS.flatMap((key) =>
        resultsByScenario[key].series.map((row) => row.endingBalance)
      )
    );
    const yMaximum = niceCeiling(maximumBalance * 1.05);
    const xPosition = (index) => margin.left + (index / lastIndex) * plotWidth;
    const yPosition = (value) => margin.top + plotHeight - (value / yMaximum) * plotHeight;

    elements.chart.replaceChildren();
    const svg = svgElement("svg", {
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "xMidYMid meet",
      focusable: "false",
    });

    for (let tick = 0; tick <= 4; tick += 1) {
      const value = (yMaximum / 4) * tick;
      const y = yPosition(value);
      svg.appendChild(
        svgElement("line", {
          x1: margin.left,
          x2: width - margin.right,
          y1: y,
          y2: y,
          class: "grid-line",
        })
      );
      svg.appendChild(
        svgElement(
          "text",
          {
            x: margin.left - 10,
            y: y + 4,
            "text-anchor": "end",
            class: "axis-label",
          },
          formatCompactMoney(value)
        )
      );
    }

    svg.appendChild(
      svgElement("line", {
        x1: margin.left,
        x2: width - margin.right,
        y1: margin.top + plotHeight,
        y2: margin.top + plotHeight,
        class: "axis-line",
      })
    );

    const tickIndices = new Set();
    const desiredTicks = Math.min(6, selectedResult.series.length);
    for (let tick = 0; tick < desiredTicks; tick += 1) {
      tickIndices.add(Math.round((tick / Math.max(1, desiredTicks - 1)) * lastIndex));
    }
    [...tickIndices].forEach((index) => {
      const row = selectedResult.series[index];
      const x = xPosition(index);
      svg.appendChild(
        svgElement(
          "text",
          {
            x,
            y: height - 20,
            "text-anchor": "middle",
            class: "axis-label",
          },
          `${row.calendarYear}`
        )
      );
    });

    const eventRow = selectedResult.series.find((row) => row.majorExpense > 0);
    if (eventRow) {
      const eventX = xPosition(eventRow.yearIndex);
      svg.appendChild(
        svgElement("line", {
          x1: eventX,
          x2: eventX,
          y1: margin.top,
          y2: margin.top + plotHeight,
          class: "event-line",
        })
      );
      svg.appendChild(
        svgElement(
          "text",
          {
            x: eventX + (eventX > width - 150 ? -6 : 6),
            y: margin.top + 13,
            "text-anchor": eventX > width - 150 ? "end" : "start",
            class: "event-label",
          },
          `Expense · age ${eventRow.age}`
        )
      );
    }

    const drawingOrder = SCENARIO_KEYS.filter((key) => key !== selectedScenario).concat(
      selectedScenario
    );
    drawingOrder.forEach((key) => {
      const result = resultsByScenario[key];
      const pathData = result.series
        .map((row, index) => {
          const command = index === 0 ? "M" : "L";
          return `${command}${xPosition(index).toFixed(2)},${yPosition(row.endingBalance).toFixed(2)}`;
        })
        .join(" ");
      svg.appendChild(
        svgElement("path", {
          d: pathData,
          class: `series-line scenario-${key}${key === selectedScenario ? " selected" : ""}`,
        })
      );

      if (key === selectedScenario) {
        const lastRow = result.series[lastIndex];
        svg.appendChild(
          svgElement("circle", {
            cx: xPosition(lastIndex),
            cy: yPosition(lastRow.endingBalance),
            r: 5,
            class: `end-dot scenario-${key}`,
          })
        );
      }
    });

    elements.chart.appendChild(svg);
    elements.chartSummary.textContent = `Under the ${
      model.SCENARIO_PRESETS[selectedScenario].label
    } scenario, savings change from ${formatMoney(plan.currentSavings)} today to ${formatMoney(
      selectedResult.retirementSavings
    )} at age ${plan.retirementAge}. The chart also shows the other two scenarios for comparison.`;
  }

  function appendTableCell(row, text, options = {}) {
    const cell = document.createElement(options.header ? "th" : "td");
    if (options.header) {
      cell.scope = "row";
    }
    cell.textContent = text;
    row.appendChild(cell);
    return cell;
  }

  function renderProjectionTable(plan, result) {
    elements.projectionTableBody.replaceChildren();
    document.getElementById(
      "projection-caption"
    ).textContent = `${model.SCENARIO_PRESETS[selectedScenario].label} scenario year-by-year projection`;

    result.series.forEach((item, index) => {
      const row = document.createElement("tr");
      if (item.majorExpense > 0) {
        row.className = "event-row";
      }

      appendTableCell(row, String(item.calendarYear), { header: true });
      appendTableCell(row, String(item.age));
      appendTableCell(row, formatMoney(item.income));
      appendTableCell(row, formatMoney(item.expenses));
      appendTableCell(row, index === 0 ? "—" : formatMoney(item.contribution));
      appendTableCell(
        row,
        index === 0 ? "—" : formatSignedMoney(item.investmentGrowth)
      );
      appendTableCell(row, item.majorExpense > 0 ? formatMoney(item.majorExpense) : "—");
      appendTableCell(row, formatMoney(item.endingBalance));
      elements.projectionTableBody.appendChild(row);
    });
  }

  function renderComparisonTable(resultsByScenario) {
    elements.comparisonTableBody.replaceChildren();

    SCENARIO_KEYS.forEach((key) => {
      const result = resultsByScenario[key];
      const status = statusDetails(result);
      const row = document.createElement("tr");
      if (key === selectedScenario) {
        row.className = "selected-row";
      }

      const scenarioCell = document.createElement("th");
      scenarioCell.scope = "row";
      const name = document.createElement("span");
      name.className = "scenario-row-label";
      name.textContent = model.SCENARIO_PRESETS[key].label;
      scenarioCell.appendChild(name);
      if (key === selectedScenario) {
        const selected = document.createElement("span");
        selected.className = "selected-row-label";
        selected.textContent = "Selected";
        scenarioCell.appendChild(selected);
      }
      if (isCustomized(key)) {
        const custom = document.createElement("span");
        custom.className = "custom-row-label";
        custom.textContent = "Customized assumptions";
        scenarioCell.appendChild(custom);
      }
      row.appendChild(scenarioCell);

      appendTableCell(
        row,
        `${formatPercent(result.assumptions.investmentReturn)} / ${formatPercent(
          result.assumptions.incomeGrowth
        )} / ${formatPercent(result.assumptions.inflation)}`
      );
      appendTableCell(row, formatMoney(result.retirementSavings));
      appendTableCell(row, formatMoney(result.retirementTarget));
      appendTableCell(row, formatSignedMoney(result.gapOrSurplus));

      const outlookCell = document.createElement("td");
      const outlook = document.createElement("span");
      outlook.className = `outlook-label ${result.status}`;
      outlook.textContent = status.comparisonLabel;
      outlookCell.appendChild(outlook);
      row.appendChild(outlookCell);

      elements.comparisonTableBody.appendChild(row);
    });
  }

  function calculateAndRender() {
    clearTimeout(renderTimer);
    renderTimer = null;
    const validation = validateAndRead();

    if (!validation.valid) {
      showInvalidResults();
      return false;
    }

    scenarioAssumptions[selectedScenario] = { ...validation.assumptions };
    renderScenarioCards();

    try {
      const resultsByScenario = SCENARIO_KEYS.reduce((results, key) => {
        results[key] = model.projectPlan(
          validation.plan,
          scenarioAssumptions[key],
          CURRENT_YEAR
        );
        return results;
      }, {});
      showValidResults();
      renderResults(validation.plan, resultsByScenario);
      return true;
    } catch (error) {
      showInvalidResults();
      elements.invalidResults.querySelector("p").textContent =
        "These values produce a projection that is too large to display safely. Try smaller amounts or rates.";
      return false;
    }
  }

  function scheduleRender() {
    clearTimeout(renderTimer);
    renderTimer = window.setTimeout(calculateAndRender, 90);
  }

  function announce(message) {
    elements.announcement.textContent = "";
    window.setTimeout(() => {
      elements.announcement.textContent = message;
    }, 20);
  }

  function resetScenarioState() {
    scenarioAssumptions = clonePresetAssumptions();
    selectedScenario = "moderate";
    loadAssumptionFields();
    renderScenarioCards();
  }

  function loadPlan(plan, announcement) {
    resetScenarioState();
    applyPlanToForm(plan);
    calculateAndRender();
    announce(announcement);
  }

  elements.form.addEventListener("input", (event) => {
    const target = event.target;
    if (target.name === "scenario" || target.id === "expense-timing-mode") {
      return;
    }

    if (target.id === "include-expense") {
      setExpenseFieldsEnabled();
    }

    if (target.id === "current-age" || target.id === "retirement-age") {
      updateExpenseTimingBounds();
    }

    if (["investment-return", "income-growth", "inflation"].includes(target.id)) {
      syncSelectedAssumptionsFromFields();
      renderScenarioCards();
    }

    scheduleRender();
  });

  elements.form.addEventListener("change", (event) => {
    const target = event.target;

    if (target.name === "scenario" && target.checked) {
      syncSelectedAssumptionsFromFields();
      selectedScenario = target.value;
      loadAssumptionFields();
      renderScenarioCards();
      calculateAndRender();
      announce(`${model.SCENARIO_PRESETS[selectedScenario].label} scenario selected.`);
      return;
    }

    if (target.id === "expense-timing-mode") {
      convertExpenseTiming(target.value);
    }

    if (target.id === "include-expense") {
      setExpenseFieldsEnabled();
    }

    calculateAndRender();
  });

  document.getElementById("restore-preset").addEventListener("click", () => {
    const preset = model.SCENARIO_PRESETS[selectedScenario];
    scenarioAssumptions[selectedScenario] = {
      investmentReturn: preset.investmentReturn,
      incomeGrowth: preset.incomeGrowth,
      inflation: preset.inflation,
    };
    loadAssumptionFields();
    renderScenarioCards();
    calculateAndRender();
    announce(`${preset.label} assumptions restored to their preset values.`);
  });

  document.getElementById("load-example").addEventListener("click", () => {
    loadPlan(WORKSHOP_EXAMPLE, "Workshop example loaded and results updated.");
  });

  document.getElementById("reset-planner").addEventListener("click", () => {
    loadPlan(DEFAULT_PLAN, "Planner reset to the starting values.");
  });

  document.getElementById("print-results").addEventListener("click", () => {
    if (calculateAndRender()) {
      window.print();
    } else {
      elements.validationSummary.focus();
      announce("Please fix the highlighted fields before printing.");
    }
  });

  window.addEventListener("beforeprint", calculateAndRender);

  // Initial render. No data is read from or written to browser storage.
  applyPlanToForm(DEFAULT_PLAN);
  loadAssumptionFields();
  renderScenarioCards();
  calculateAndRender();
})();
