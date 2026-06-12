# EcoTrace - Carbon Footprint Awareness Platform

EcoTrace is a premium, interactive web-based platform designed to help individuals understand, track, and reduce their annual carbon footprint. It features an interactive, real-time carbon calculator, customizable green commitment checksheets, carbon offset simulators, and a mock AI advice generator.

## Key Features

1. **Detailed Carbon Calculator**: Calculates emissions dynamically across Transportation, Home Energy, Food & Diet, and Lifestyle using science-backed conversion factors.
2. **Dynamic Data Visualizations**: Rendered using Chart.js, providing visual representation of emissions breakdowns and benchmarking metrics relative to national averages and the Paris Agreement target (2.0 Tons CO2e/year).
3. **Reduction Tracker**: Interactive commitments dashboard that shows how much carbon can be reduced by taking actions (e.g. switching to LEDs, going car-free once a week).
4. **AI Recommendation Engine (Simulation)**: Offers customized recommendations depending on the user's highest emitting categories.
5. **Interactive Offset Calculator**: A simulator to see what it would cost to neutralize residual emissions through forestry, renewable power, and social impact programs. Generates verification certificates.

## Technical Implementation

- **Structure**: Semantic HTML5 with complete ARIA roles and labels for high accessibility.
- **Styling**: Vanilla CSS3 with standard custom HSL styling and full Support for Light & Dark Themes.
- **Charts**: Interactive widgets powered by Chart.js.
- **Calculations**: Grounded in EPA (Environmental Protection Agency) and DEFRA (Department for Environment, Food & Rural Affairs) conversion coefficients:
  - **Gasoline Car**: 0.41 kg CO2e per mile
  - **Diesel Car**: 0.45 kg CO2e per mile
  - **Hybrid Car**: 0.21 kg CO2e per mile
  - **EV Car**: 0.08 kg CO2e per mile (indirect grid average)
  - **Flights**: 140 kg CO2e per hour
  - **Public Transit**: 50 g CO2e per mile
  - **Electricity**: 0.38 kg CO2e per kWh
  - **Natural Gas**: 5.3 kg CO2e per therm

## How to Run Locally

EcoTrace is designed to be lightweight and portable. Because it is a static Single Page Application (SPA), you can run it directly:

1. Open `index.html` in any modern web browser.
2. Alternatively, run a local development server in the directory:
   ```bash
   npx serve .
   ```
   or using Python:
   ```bash
   python -m http.server 8000
   ```
