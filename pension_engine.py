from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List


class ValidationError(ValueError):
    """Raised when a pension request contains invalid values."""


@dataclass
class UserProfile:
    name: str
    monthly_salary: float
    employee_rate: float
    years_to_retirement: int


class ContributionService:
    def __init__(self, employer_rate: float = 0.05) -> None:
        self.employer_rate = employer_rate

    def calculate_breakdown(self, user: UserProfile) -> Dict[str, float]:
        monthly_employee = user.monthly_salary * user.employee_rate
        monthly_employer = user.monthly_salary * self.employer_rate
        yearly_employee = monthly_employee * 12
        yearly_employer = monthly_employer * 12
        yearly_total = yearly_employee + yearly_employer

        return {
            "monthly_employee": round(monthly_employee, 2),
            "monthly_employer": round(monthly_employer, 2),
            "monthly_total": round(monthly_employee + monthly_employer, 2),
            "yearly_employee": round(yearly_employee, 2),
            "yearly_employer": round(yearly_employer, 2),
            "yearly_total": round(yearly_total, 2),
        }


class PensionCalculator:
    def __init__(self, interest_rate: float = 0.07) -> None:
        self.interest_rate = interest_rate

    def calculate_projection(
        self, yearly_contribution: float, years: int, annual_rate: float | None = None
    ) -> Dict[str, object]:
        rate = self.interest_rate if annual_rate is None else annual_rate
        balance = 0.0
        yearly_history: List[Dict[str, float]] = []

        for year in range(1, years + 1):
            opening_balance = balance
            growth = (opening_balance + yearly_contribution) * rate
            closing_balance = (opening_balance + yearly_contribution) * (1 + rate)
            balance = closing_balance
            yearly_history.append(
                {
                    "year": year,
                    "opening_balance": round(opening_balance, 2),
                    "contribution": round(yearly_contribution, 2),
                    "growth": round(growth, 2),
                    "closing_balance": round(closing_balance, 2),
                }
            )

        total_contributions = yearly_contribution * years
        growth_value = balance - total_contributions

        return {
            "final_balance": round(balance, 2),
            "total_contributions": round(total_contributions, 2),
            "growth_value": round(growth_value, 2),
            "history": yearly_history,
        }

    @staticmethod
    def estimate_monthly_income(final_balance: float, withdrawal_rate: float = 0.04) -> float:
        return round((final_balance * withdrawal_rate) / 12, 2)


class AIPredictionService:
    def predict(self, yearly_contribution: float, years: int) -> Dict[str, Dict[str, float]]:
        scenarios = {
            "Worst Case (5%)": 0.05,
            "Average Case (7%)": 0.07,
            "Best Case (10%)": 0.10,
        }

        calculator = PensionCalculator()
        results: Dict[str, Dict[str, float]] = {}

        for scenario, rate in scenarios.items():
            projection = calculator.calculate_projection(yearly_contribution, years, annual_rate=rate)
            results[scenario] = {
                "rate": round(rate * 100, 2),
                "final_balance": projection["final_balance"],
                "growth_value": projection["growth_value"],
            }

        return results


class PensionReportService:
    def __init__(
        self,
        employer_rate: float = 0.05,
        default_growth_rate: float = 0.07,
    ) -> None:
        self.contribution_service = ContributionService(employer_rate=employer_rate)
        self.calculator = PensionCalculator(interest_rate=default_growth_rate)
        self.ai_service = AIPredictionService()
        self.default_growth_rate = default_growth_rate

    def build_report(self, payload: Dict[str, object]) -> Dict[str, object]:
        user = self._build_user(payload)
        contribution_breakdown = self.contribution_service.calculate_breakdown(user)
        yearly_total = contribution_breakdown["yearly_total"]
        core_projection = self.calculator.calculate_projection(yearly_total, user.years_to_retirement)
        monthly_income = self.calculator.estimate_monthly_income(core_projection["final_balance"])
        replacement_ratio = round(monthly_income / user.monthly_salary, 2) if user.monthly_salary else 0
        prediction_results = self.ai_service.predict(yearly_total, user.years_to_retirement)

        return {
            "user": {
                "name": user.name,
                "monthly_salary": round(user.monthly_salary, 2),
                "employee_rate_percent": round(user.employee_rate * 100, 2),
                "years_to_retirement": user.years_to_retirement,
            },
            "assumptions": {
                "employer_rate_percent": round(self.contribution_service.employer_rate * 100, 2),
                "baseline_growth_percent": round(self.default_growth_rate * 100, 2),
                "income_rule": "Estimated retirement income uses a simple 4% annual withdrawal rule.",
            },
            "contributions": contribution_breakdown,
            "core_projection": {
                "estimated_pension": core_projection["final_balance"],
                "total_contributions": core_projection["total_contributions"],
                "investment_growth": core_projection["growth_value"],
                "estimated_monthly_income": monthly_income,
                "replacement_ratio": replacement_ratio,
                "readiness_label": self._readiness_label(replacement_ratio),
                "yearly_timeline": core_projection["history"],
            },
            "ai_forecast": prediction_results,
        }

    def _build_user(self, payload: Dict[str, object]) -> UserProfile:
        name = str(payload.get("name", "")).strip()
        if not name:
            raise ValidationError("Please provide the member's name.")

        try:
            monthly_salary = float(payload.get("monthly_salary", 0))
            employee_rate = float(payload.get("employee_rate", 0))
            years_to_retirement = int(payload.get("years_to_retirement", 0))
        except (TypeError, ValueError) as exc:
            raise ValidationError("Salary, contribution rate, and years must be numeric.") from exc

        if monthly_salary <= 0:
            raise ValidationError("Monthly salary must be greater than zero.")
        if not 0 < employee_rate <= 0.3:
            raise ValidationError("Contribution rate must be between 0 and 0.30.")
        if not 1 <= years_to_retirement <= 50:
            raise ValidationError("Years to retirement must be between 1 and 50.")

        return UserProfile(
            name=name,
            monthly_salary=monthly_salary,
            employee_rate=employee_rate,
            years_to_retirement=years_to_retirement,
        )

    @staticmethod
    def _readiness_label(replacement_ratio: float) -> str:
        if replacement_ratio >= 0.6:
            return "Strong retirement readiness"
        if replacement_ratio >= 0.35:
            return "Moderate retirement readiness"
        return "Growth opportunity"
