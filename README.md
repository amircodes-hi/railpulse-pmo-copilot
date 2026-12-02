# 🚄 RailPulse PMO — Infrastructure & Consulting Project Control Copilot

**An interactive Earned Value Management (EVM), consultant utilization, and AI risk-briefing dashboard built for European railway, energy, and digital transformation PMO teams.**

🔗 **Live Interactive Demo:** [Launch RailPulse PMO](https://railpulse-pmo-copilot.vercel.app/) *(Works immediately in zero-key Demo Mode — no API key required)*

![RailPulse PMO Dashboard](./screenshots/dashboard.png)

---

## 1. Business Problem
Engineering and technical consulting Business Units lose margin silently through late schedule slippage, unmonitored consultant bench time, and slow manual steering-committee reporting. **RailPulse PMO** pairs transparent deterministic **Earned Value Management (EVM)** math with a **Gemini AI Executive Copilot** so PMOs and Business Managers can spot cost/schedule drift early, simulate recovery scenarios, and produce bilingual executive briefs in seconds.

---

## 2. Key Features
- **Live EVM & Margin Engine:** Automatically computes `CPI = EV / AC`, `SPI = EV / PV`, `CV`, `SV`, `EAC = BAC / CPI`, and work-package **Gross Margin %**, flagging Red/Amber/Green status dynamically across 6 editable infrastructure & digital work-packages (plus custom CSV upload).
- **What-If Recovery Simulator:** Adjust consultant allocation, daily billing rate (€), schedule mitigation, and utilization (%) to compare current forecast vs. recovery impact on EAC and gross margin.
- **Gemini AI Steering-Committee Copilot (EN / IT):** Drafts Pyramid-Principle weekly risk briefs (headline status, root causes, owner/deadline mitigations, client talking points) in built-in **Demo Mode** or live with a user-supplied Gemini API key.
- **Executive Visuals & Exports:** PV/EV/AC comparison chart, CPI × SPI quadrant scatter plot, Markdown brief copy, and CSV portfolio export.

![AI Steering Brief & Recovery Simulator](./screenshots/ai-brief.png)

---

## 3. Core EVM & Financial Formulas

| Metric | Formula | Operational Meaning |
| :--- | :--- | :--- |
| **CPI** (Cost Performance Index) | `EV / AC` | `< 1.00` indicates cost overrun per euro spent |
| **SPI** (Schedule Performance Index) | `EV / PV` | `< 1.00` indicates schedule slippage vs. baseline |
| **EAC** (Estimate at Completion) | `BAC / CPI` | Projected final cost at current efficiency rate |
| **Work-Package Gross Margin** | `(Billing Rate - Loaded Cost) / Billing Rate` | Direct consulting delivery profitability |

---

## 4. Tech Stack & Author
- **Stack:** Google AI Studio · Gemini API (Zero-Key Demo Mode + Client-Side BYOK) · React · Vite · Tailwind CSS · Interactive Charts
- **Author:** **Amir Hesam Inanloo** — B.Sc. Business Administration (University of Naples Parthenope) · Co-Founder & CEO @ Refluenz  
- 🔗 [LinkedIn](https://www.linkedin.com/in/amirhesaminanloo/) | 💻 [GitHub](https://github.com/amircodes-hi) | 📫 `amirhesam_inanloo@yahoo.com`
