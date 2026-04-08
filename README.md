# MEMBERS PRESENT
Adrian Githinji 668211
Joy Mwende 669063
Remilda Nobiri 670473
Daniella Chege 668832
Esther Githinji 670776
Sharyl Letinina 669864

# Pension Showcase

Pension Showcase is a self-contained local web app that upgrades the original two Python console programs into a polished presentation-ready demo.

## What it includes

- Core Pension System logic for employee and employer contributions
- Compound-interest pension projection
- AI-style scenario forecasting for worst, average, and best cases
- A browser interface that runs entirely on `localhost`
- No third-party Python packages required

## Run locally

```powershell
cd c:\Users\HP\community-shed\pension-showcase
python app.py
```

Then open `http://127.0.0.1:8100` in your browser.

## Inputs

- Member name
- Monthly salary
- Employee contribution rate
- Years to retirement

## Outputs

- Monthly and yearly contribution breakdown
- Estimated pension under the baseline model
- Total contribution value
- Investment growth value
- Estimated monthly retirement income
- AI prediction scenarios at 5%, 7%, and 10%

## Architecture

- `pension_engine.py`: business logic for the two original programs
- `app.py`: lightweight local HTTP server and API
- `static/`: browser interface assets
