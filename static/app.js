const EMPLOYER_RATE = 0.05;
const BASELINE_RATE = 0.07;

const form = document.getElementById("pension-form");
const demoFillButton = document.getElementById("demo-fill");
const submitButton = document.getElementById("submit-button");
const statusMessage = document.getElementById("status-message");
const emptyState = document.getElementById("empty-state");
const results = document.getElementById("results");
const presetButtons = Array.from(document.querySelectorAll(".preset-chip"));

const nameInput = document.getElementById("name");
const salaryInput = document.getElementById("monthly_salary");
const rateInput = document.getElementById("employee_rate");
const yearsInput = document.getElementById("years_to_retirement");

const previewTitle = document.getElementById("preview-title");
const previewLabel = document.getElementById("preview-label");
const previewEmployee = document.getElementById("preview-employee");
const previewEmployer = document.getElementById("preview-employer");
const previewYearly = document.getElementById("preview-yearly");
const previewBalance = document.getElementById("preview-balance");

const currencyFormatter = new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 2,
});

function formatCurrency(value) {
    return currencyFormatter.format(Number(value || 0));
}

function formatPercent(value) {
    return `${Math.round(Number(value || 0) * 100)}%`;
}

function formatRatioPercent(value) {
    return `${Math.round(Number(value || 0))}%`;
}

function formatSignedCurrency(value) {
    const numericValue = Number(value || 0);
    if (numericValue === 0) {
        return "Same as baseline";
    }
    return `${numericValue > 0 ? "+" : "-"}${formatCurrency(Math.abs(numericValue))}`;
}

function setStatus(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("notice--error", isError);
}

function calculateProjection(yearlyContribution, years, rate = BASELINE_RATE) {
    let balance = 0;
    for (let year = 0; year < years; year += 1) {
        balance = (balance + yearlyContribution) * (1 + rate);
    }
    return balance;
}

function getFormValues() {
    return {
        name: nameInput.value.trim(),
        monthlySalary: Number(salaryInput.value),
        employeeRate: Number(rateInput.value),
        yearsToRetirement: Number(yearsInput.value),
    };
}

function updateLivePreview() {
    const values = getFormValues();
    const hasSalary = Number.isFinite(values.monthlySalary) && values.monthlySalary > 0;
    const hasRate = Number.isFinite(values.employeeRate) && values.employeeRate > 0;
    const hasYears = Number.isFinite(values.yearsToRetirement) && values.yearsToRetirement > 0;

    if (!hasSalary || !hasRate) {
        previewTitle.textContent = "Estimate as you type";
        previewLabel.textContent = "Waiting for inputs";
        previewEmployee.textContent = formatCurrency(0);
        previewEmployer.textContent = formatCurrency(0);
        previewYearly.textContent = formatCurrency(0);
        previewBalance.textContent = formatCurrency(0);
        return;
    }

    const monthlyEmployee = values.monthlySalary * values.employeeRate;
    const monthlyEmployer = values.monthlySalary * EMPLOYER_RATE;
    const yearlyContribution = (monthlyEmployee + monthlyEmployer) * 12;
    const previewProjection = hasYears
        ? calculateProjection(yearlyContribution, values.yearsToRetirement, BASELINE_RATE)
        : 0;

    previewTitle.textContent = `${formatCurrency(yearlyContribution)} could be saved each year`;
    previewLabel.textContent = hasYears
        ? `${values.yearsToRetirement} year horizon`
        : "Add retirement years";
    previewEmployee.textContent = formatCurrency(monthlyEmployee);
    previewEmployer.textContent = formatCurrency(monthlyEmployer);
    previewYearly.textContent = formatCurrency(yearlyContribution);
    previewBalance.textContent = formatCurrency(previewProjection);
}

function setPresetActive(targetButton) {
    presetButtons.forEach((button) => {
        button.classList.toggle("preset-chip--active", button === targetButton);
    });
}

function applyPreset(button) {
    nameInput.value = button.dataset.name || "";
    salaryInput.value = button.dataset.salary || "";
    rateInput.value = button.dataset.rate || "";
    yearsInput.value = button.dataset.years || "";
    setPresetActive(button);
    updateLivePreview();
    setStatus("Preset loaded. Review the values, then run the full pension analysis.");
}

function populateSummary(report) {
    document.getElementById("member-name").textContent = report.user.name;
    document.getElementById("member-snapshot").textContent =
        `${formatCurrency(report.user.monthly_salary)} salary | ${report.user.years_to_retirement} years to retirement`;

    document.getElementById("readiness-label").textContent = report.core_projection.readiness_label;
    document.getElementById("readiness-caption").textContent =
        `Estimated income replacement: ${formatPercent(report.core_projection.replacement_ratio)} of current salary.`;

    const worstCase = report.ai_forecast["Worst Case (5%)"].final_balance;
    const bestCase = report.ai_forecast["Best Case (10%)"].final_balance;
    const scenarioSpread = bestCase - worstCase;
    document.getElementById("scenario-spread").textContent = formatCurrency(scenarioSpread);
    document.getElementById("scenario-spread-caption").textContent =
        "Difference between the lowest and highest growth outcomes.";

    const employeeShare = report.contributions.yearly_employee / report.contributions.yearly_total;
    const employerShare = report.contributions.yearly_employer / report.contributions.yearly_total;
    document.getElementById("contribution-mix").textContent =
        `${Math.round(employeeShare * 100)} / ${Math.round(employerShare * 100)}`;
    document.getElementById("contribution-mix-caption").textContent =
        "Employee share vs employer share of yearly pension funding.";

    document.getElementById("estimated-pension").textContent = formatCurrency(report.core_projection.estimated_pension);
    document.getElementById("yearly-contribution").textContent = formatCurrency(report.contributions.yearly_total);
    document.getElementById("investment-growth").textContent = formatCurrency(report.core_projection.investment_growth);
    document.getElementById("monthly-income").textContent = formatCurrency(report.core_projection.estimated_monthly_income);

    document.getElementById("monthly-employee").textContent = formatCurrency(report.contributions.monthly_employee);
    document.getElementById("monthly-employer").textContent = formatCurrency(report.contributions.monthly_employer);
    document.getElementById("yearly-employee").textContent = formatCurrency(report.contributions.yearly_employee);
    document.getElementById("yearly-employer").textContent = formatCurrency(report.contributions.yearly_employer);
    document.getElementById("yearly-total-breakdown").textContent = formatCurrency(report.contributions.yearly_total);
}

function renderStory(report) {
    const baseline = report.core_projection.estimated_pension;
    const downside = report.ai_forecast["Worst Case (5%)"].final_balance;
    const upside = report.ai_forecast["Best Case (10%)"].final_balance;
    const replacementRatio = Math.min(report.core_projection.replacement_ratio * 100, 100);

    document.getElementById("story-title").textContent =
        `${report.user.name} could build ${formatCurrency(baseline)} by retirement.`;
    document.getElementById("story-text").textContent =
        `At the current contribution strategy, the baseline model suggests an estimated monthly retirement income of ${formatCurrency(report.core_projection.estimated_monthly_income)}. Scenario analysis places the outlook between ${formatCurrency(downside)} and ${formatCurrency(upside)} depending on growth conditions.`;

    document.getElementById("story-baseline-tag").textContent =
        `Baseline 7%: ${formatCurrency(baseline)}`;
    document.getElementById("story-downside-tag").textContent =
        `Downside 5%: ${formatCurrency(downside)}`;
    document.getElementById("story-upside-tag").textContent =
        `Upside 10%: ${formatCurrency(upside)}`;

    document.getElementById("replacement-ratio").textContent = formatRatioPercent(replacementRatio);
    document.getElementById("gauge-caption").textContent =
        `${report.core_projection.readiness_label}. This model currently replaces about ${formatRatioPercent(replacementRatio)} of monthly salary.`;
    document.getElementById("gauge-ring").style.setProperty("--progress", `${replacementRatio}%`);
}

function getScenarioVariant(label) {
    if (label.includes("Worst")) {
        return {
            className: "scenario-card scenario-card--worst",
            tone: "Protective view",
        };
    }
    if (label.includes("Best")) {
        return {
            className: "scenario-card scenario-card--best",
            tone: "Upside view",
        };
    }
    return {
        className: "scenario-card scenario-card--average",
        tone: "Reference model",
    };
}

function renderScenarios(report) {
    const scenarioGrid = document.getElementById("scenario-grid");
    const scenarioBars = document.getElementById("scenario-bars");
    const scenarios = Object.entries(report.ai_forecast);
    const baselineValue = report.core_projection.estimated_pension;
    const maxValue = Math.max(...scenarios.map(([, data]) => data.final_balance));

    scenarioGrid.innerHTML = scenarios
        .map(([label, data]) => {
            const variant = getScenarioVariant(label);
            const delta = data.final_balance - baselineValue;

            return `
                <article class="${variant.className}">
                    <div class="scenario-top">
                        <div>
                            <p>${label}</p>
                            <small>${data.rate}% annual growth</small>
                        </div>
                        <span class="scenario-tone">${variant.tone}</span>
                    </div>
                    <strong>${formatCurrency(data.final_balance)}</strong>
                    <span class="scenario-growth">Growth created: ${formatCurrency(data.growth_value)}</span>
                    <span class="scenario-delta">${formatSignedCurrency(delta)}</span>
                </article>
            `;
        })
        .join("");

    scenarioBars.innerHTML = scenarios
        .map(([label, data]) => {
            const width = maxValue > 0 ? Math.max((data.final_balance / maxValue) * 100, 10) : 0;
            return `
                <div class="bar-row">
                    <div class="bar-meta">
                        <span>${label}</span>
                        <span>${formatCurrency(data.final_balance)}</span>
                    </div>
                    <div class="bar-track">
                        <div class="bar-fill" style="width: ${width}%"></div>
                    </div>
                </div>
            `;
        })
        .join("");
}

function renderTimeline(report) {
    const timelineRows = report.core_projection.yearly_timeline.slice(-6);
    const tableBody = document.getElementById("timeline-table");

    tableBody.innerHTML = timelineRows
        .map((year, index) => `
            <tr class="${index === timelineRows.length - 1 ? "table-row--final" : ""}">
                <td>${year.year}</td>
                <td>${formatCurrency(year.opening_balance)}</td>
                <td>${formatCurrency(year.contribution)}</td>
                <td>${formatCurrency(year.growth)}</td>
                <td>${formatCurrency(year.closing_balance)}</td>
            </tr>
        `)
        .join("");
}

function setLoadingState(isLoading) {
    submitButton.disabled = isLoading;
    submitButton.textContent = isLoading ? "Analyzing..." : "Run Pension Analysis";
}

async function analyzePension(payload) {
    const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
    }

    return data;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
        name: nameInput.value.trim(),
        monthly_salary: Number(salaryInput.value),
        employee_rate: Number(rateInput.value),
        years_to_retirement: Number(yearsInput.value),
    };

    setLoadingState(true);
    setStatus("Running the core pension calculation and AI scenario forecast...");

    try {
        const report = await analyzePension(payload);

        populateSummary(report);
        renderStory(report);
        renderScenarios(report);
        renderTimeline(report);

        emptyState.classList.add("hidden");
        results.classList.remove("hidden");
        results.classList.add("results--visible");

        setStatus(
            `${report.user.name}'s projection is ready. Baseline estimate: ${formatCurrency(report.core_projection.estimated_pension)}.`
        );

        if (window.innerWidth < 1100) {
            results.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    } catch (error) {
        setStatus(error.message, true);
    } finally {
        setLoadingState(false);
    }
});

demoFillButton.addEventListener("click", () => {
    nameInput.value = "Alice Mwangi";
    salaryInput.value = "85000";
    rateInput.value = "0.10";
    yearsInput.value = "25";
    setPresetActive(presetButtons[1] || null);
    updateLivePreview();
    setStatus("Demo values loaded. Submit the form to generate the pension analysis.");
});

presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
        applyPreset(button);
    });
});

[nameInput, salaryInput, rateInput, yearsInput].forEach((input) => {
    input.addEventListener("input", () => {
        setPresetActive(null);
        updateLivePreview();
    });
});

updateLivePreview();
