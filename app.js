// EcoTrace Carbon Footprint Platform Logic
'use strict';

// -------------------------------------------------------------
// STATE MANAGEMENT & EMISSION COEFFICIENTS
// -------------------------------------------------------------
const state = {
  // Calculator inputs
  carMiles: 5000,
  fuelType: 'hybrid',
  flights: 10,
  transitMilesAnnual: 1000,
  electricityKwhMonthly: 500,
  cleanEnergyMix: 0,
  gasThermsMonthly: 30,
  householdSize: 1,
  dietType: 'average',
  foodWaste: 'medium',
  localFood: 'rarely',
  shoppingHabits: 'average',
  recycling: 'yes',
  composting: 'no',
  
  // Calculated outputs (Tons CO2e / Year)
  emissions: {
    transport: 0,
    energy: 0,
    food: 0,
    lifestyle: 0,
    total: 0
  },
  
  // Commitments state
  activeCommitments: {},
  totalSavings: 0,
  
  // Offset state
  offsetPercentage: 50,
  offsetTons: 0,
  remainingTons: 0,
  activeProjectCostPerTon: 10 // Default wind
};

// Emission Coefficients (Metric Tons CO2e per unit)
const coefficients = {
  car: {
    gasoline: 0.00041,  // Tons CO2 per mile (0.41 kg)
    diesel: 0.00045,    // Tons CO2 per mile (0.45 kg)
    hybrid: 0.00021,    // Tons CO2 per mile (0.21 kg)
    ev: 0.00008         // Tons CO2 per mile (0.08 kg)
  },
  flightHour: 0.14,     // Tons CO2 per flight hour (140 kg)
  transitMile: 0.00005, // Tons CO2 per public transit mile (50 g)
  
  electricityKwh: 0.00038, // Tons CO2 per kWh (0.38 kg)
  gasTherm: 0.0053,        // Tons CO2 per therm (5.3 kg)
  
  diet: {
    'meat-heavy': 3.2,
    'average': 2.4,
    'low-meat': 1.8,
    'vegetarian': 1.4,
    'vegan': 1.1
  },
  foodWaste: {
    high: 0.5,
    medium: 0.25,
    low: 0.05
  },
  localFoodFactor: {
    rarely: 0.2,
    mostly: 0.0,
    entirely: -0.15
  },
  
  shopping: {
    high: 1.4,
    average: 0.7,
    minimalist: 0.2
  },
  recyclingFactor: {
    yes: -0.15,
    no: 0.08
  },
  compostingFactor: {
    yes: -0.08,
    no: 0.02
  }
};

// Global element selectors (populated on DOM ready)
let elements = {};
let charts = {};

// -------------------------------------------------------------
// CALCULATION LOGIC
// -------------------------------------------------------------
function calculateFootprint() {
  // 1. Transportation
  const carEmissions = state.carMiles * coefficients.car[state.fuelType];
  const flightEmissions = state.flights * coefficients.flightHour;
  const transitEmissions = state.transitMilesAnnual * coefficients.transitMile;
  state.emissions.transport = Number((carEmissions + flightEmissions + transitEmissions).toFixed(2));
  
  // 2. Home Energy
  const electricityKwh = state.electricityKwhMonthly * 12;
  const greenOffset = electricityKwh * (state.cleanEnergyMix / 100);
  const netElectricityKwh = electricityKwh - greenOffset;
  const electricityEmissions = netElectricityKwh * coefficients.electricityKwh;
  
  const gasTherms = state.gasThermsMonthly * 12;
  const gasEmissions = gasTherms * coefficients.gasTherm;
  
  // Divide shared utilities by household size
  const sharedEnergyEmissions = (electricityEmissions + gasEmissions) / state.householdSize;
  state.emissions.energy = Number(sharedEnergyEmissions.toFixed(2));
  
  // 3. Food & Diet
  const baseDiet = coefficients.diet[state.dietType];
  const wasteFactor = coefficients.foodWaste[state.foodWaste];
  const localFactor = coefficients.localFoodFactor[state.localFood];
  state.emissions.food = Number((baseDiet + wasteFactor + localFactor).toFixed(2));
  
  // 4. Lifestyle & Shopping
  const baseShopping = coefficients.shopping[state.shoppingHabits];
  const recycleOffset = coefficients.recyclingFactor[state.recycling];
  const compostOffset = coefficients.compostingFactor[state.composting];
  state.emissions.lifestyle = Number(Math.max(0.1, baseShopping + recycleOffset + compostOffset).toFixed(2));
  
  // Total calculation
  state.emissions.total = Number((state.emissions.transport + state.emissions.energy + state.emissions.food + state.emissions.lifestyle).toFixed(2));
  
  // Update live indicators
  if (elements.calcLiveTotal) {
    elements.calcLiveTotal.textContent = state.emissions.total.toFixed(1);
  }
  
  // Trigger dependent calculations
  updateOffsets();
}

function updateOffsets() {
  const rawVal = state.emissions.total * (state.offsetPercentage / 100);
  state.offsetTons = Number(rawVal.toFixed(2));
  state.remainingTons = Number((state.emissions.total - state.offsetTons).toFixed(2));
  
  // Update UI elements
  if (elements.offsetFootprintBase) elements.offsetFootprintBase.textContent = `${state.emissions.total.toFixed(1)} Tons`;
  if (elements.offsetFootprintTons) elements.offsetFootprintTons.textContent = `${state.offsetTons.toFixed(1)} Tons`;
  if (elements.offsetFootprintRemain) elements.offsetFootprintRemain.textContent = `${state.remainingTons.toFixed(1)} Tons`;
  
  // Net Zero display
  if (elements.netZeroSeal) {
    elements.netZeroSeal.style.display = state.offsetPercentage === 100 ? 'flex' : 'none';
  }
  
  // Calculate Project Costs & Equivs
  if (elements.rforTotalCost) elements.rforTotalCost.textContent = Math.round(state.offsetTons * 15);
  if (elements.windTotalCost) elements.windTotalCost.textContent = Math.round(state.offsetTons * 10);
  if (elements.stoveTotalCost) elements.stoveTotalCost.textContent = Math.round(state.offsetTons * 8);
  
  if (elements.rforEquiv) elements.rforEquiv.textContent = `Requires ${Math.round(state.offsetTons * 6)} tree seedlings`;
  if (elements.windEquiv) elements.windEquiv.textContent = `Funds ${Math.round(state.offsetTons * 1.25 * 10) / 10} MWh grid power`;
  if (elements.stoveEquiv) elements.stoveEquiv.textContent = `Saves ${Math.round(state.offsetTons * 0.35 * 10) / 10} wood cords`;
  
  // Climate Impact Stats
  if (elements.impactCo2Saved) elements.impactCo2Saved.textContent = `${state.offsetTons.toFixed(1)} Tons`;
  if (elements.impactTrees) elements.impactTrees.textContent = Math.round(state.offsetTons * 5.8 * 10);
  if (elements.impactMiles) elements.impactMiles.textContent = Math.round(state.offsetTons * 2400).toLocaleString();
  if (elements.impactTrash) elements.impactTrash.textContent = Math.round(state.offsetTons * 43).toLocaleString();
}

// -------------------------------------------------------------
// UPDATE DASHBOARD METRICS & BENCHMARKS
// -------------------------------------------------------------
function updateDashboardUI() {
  const total = state.emissions.total;
  if (elements.totalFootprintVal) {
    elements.totalFootprintVal.textContent = total.toFixed(1);
  }
  
  // Threshold and badge updates
  let level = 'Average';
  if (total <= 3.5) {
    level = 'Eco Leader';
    if (elements.footprintLevelBadge) {
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(46, 196, 182, 0.2)';
      elements.footprintLevelBadge.style.color = '#2ec4b6';
    }
  } else if (total <= 7.0) {
    level = 'Moderate';
    if (elements.footprintLevelBadge) {
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(0, 180, 216, 0.2)';
      elements.footprintLevelBadge.style.color = '#00b4d8';
    }
  } else {
    level = 'High Footprint';
    if (elements.footprintLevelBadge) {
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(230, 57, 70, 0.2)';
      elements.footprintLevelBadge.style.color = '#e63946';
    }
  }
  if (elements.footprintLevelBadge) {
    elements.footprintLevelBadge.textContent = level;
  }
  
  // Progress relative to Paris Agreement (2 tons)
  const targetPercent = Math.round((total / 2.0) * 100);
  if (elements.targetPercentText) {
    elements.targetPercentText.textContent = `${targetPercent}% of target`;
  }
  
  // Fill gauge (capped at 100 for safety width)
  const progressWidth = Math.min(100, Math.max(5, (2.0 / total) * 100));
  if (elements.footprintProgressFill) {
    elements.footprintProgressFill.style.width = `${progressWidth}%`;
    if (total <= 2.0) {
      elements.footprintProgressFill.style.background = 'linear-gradient(to right, #2ec4b6, #00b4d8)';
    } else {
      elements.footprintProgressFill.style.background = 'linear-gradient(to right, #ffb703, #e63946)';
    }
  }
  
  // Summary Text
  const nationalAvg = 16.0;
  const diffPct = Math.round(((nationalAvg - total) / nationalAvg) * 100);
  if (elements.footprintSummaryText) {
    if (diffPct > 0) {
      elements.footprintSummaryText.innerHTML = `Your footprint is <strong>${diffPct}% lower</strong> than the national average (16 tons), but still above the global target.`;
    } else {
      elements.footprintSummaryText.innerHTML = `Your footprint is <strong>${Math.abs(diffPct)}% higher</strong> than the national average. Let's look at reduction options.`;
    }
  }
  
  // Dynamic Improvement Areas List
  if (elements.dashboardTipsList) {
    elements.dashboardTipsList.innerHTML = '';
    const tips = [
      { category: 'transport', title: 'Optimize Your Commute', icon: '<i class="fa-solid fa-car"></i>', desc: 'Try carpooling or using public transit to decrease transportation emissions.' },
      { category: 'energy', title: 'Invest in Renewable Mix', icon: '<i class="fa-solid fa-house"></i>', desc: 'Switching home electricity to green utility providers removes coal load.' },
      { category: 'food', title: 'Mindful Dietary Selection', icon: '<i class="fa-solid fa-utensils"></i>', desc: 'Slightly reducing beef and dairy intake shifts your food balance.' }
    ];
    
    // Sort tips based on highest emitting category to prioritize suggestions
    const categoriesSorted = Object.keys(state.emissions)
      .filter(k => k !== 'total')
      .sort((a, b) => state.emissions[b] - state.emissions[a]);
        
    categoriesSorted.forEach(cat => {
      const tip = tips.find(t => t.category === cat);
      if (tip) {
        elements.dashboardTipsList.innerHTML += `
          <div class="tip-item">
            <div class="tip-icon">${tip.icon}</div>
            <div class="tip-info">
              <h4>${tip.title}</h4>
              <p>${tip.desc} (Your emissions here: ${state.emissions[cat]} tons)</p>
            </div>
          </div>
        `;
      }
    });
  }
  
  // Update charts data structures
  if (charts.breakdown) {
    charts.breakdown.data.datasets[0].data = [
      state.emissions.transport,
      state.emissions.energy,
      state.emissions.food,
      state.emissions.lifestyle
    ];
    charts.breakdown.update();
  }
  
  if (charts.benchmark) {
    charts.benchmark.data.datasets[0].data[0] = state.emissions.total;
    charts.benchmark.update();
  }
}

// -------------------------------------------------------------
// COMMITMENTS CONTROLLER
// -------------------------------------------------------------
function updateCommitmentsUI() {
  if (elements.commStartFootprint) {
    elements.commStartFootprint.textContent = `${state.emissions.total.toFixed(1)} Tons`;
  }
  
  let savings = 0;
  
  if (elements.commitmentCheckboxes) {
    elements.commitmentCheckboxes.forEach(box => {
      const id = box.id;
      let commSavings = 0;
      
      if (id === 'comm-led') {
        const electricityKwh = state.electricityKwhMonthly * 12;
        const greenOffset = electricityKwh * (state.cleanEnergyMix / 100);
        const netElectricityKwh = electricityKwh - greenOffset;
        const electricityEmissions = (netElectricityKwh * coefficients.electricityKwh) / state.householdSize;
        commSavings = electricityEmissions * 0.10;
        commSavings = Math.min(0.4, Math.max(0.05, commSavings));
      } else if (id === 'comm-thermostat') {
        const gasTherms = state.gasThermsMonthly * 12;
        const gasEmissions = (gasTherms * coefficients.gasTherm) / state.householdSize;
        commSavings = gasEmissions * 0.08;
        commSavings = Math.min(0.3, Math.max(0.05, commSavings));
      } else if (id === 'comm-meatless') {
        const baseDiet = coefficients.diet[state.dietType];
        const wasteFactor = coefficients.foodWaste[state.foodWaste];
        const localFactor = coefficients.localFoodFactor[state.localFood];
        const foodEmissions = baseDiet + wasteFactor + localFactor;
        commSavings = foodEmissions * 0.15;
      } else if (id === 'comm-carfree') {
        const carEmissions = state.carMiles * coefficients.car[state.fuelType];
        commSavings = carEmissions / 7;
      } else if (id === 'comm-dry') {
        const electricityKwh = state.electricityKwhMonthly * 12;
        const greenOffset = electricityKwh * (state.cleanEnergyMix / 100);
        const netElectricityKwh = electricityKwh - greenOffset;
        const electricityEmissions = (netElectricityKwh * coefficients.electricityKwh) / state.householdSize;
        commSavings = electricityEmissions * 0.05;
      } else if (id === 'comm-compost') {
        const wasteFactor = coefficients.foodWaste[state.foodWaste];
        commSavings = wasteFactor * 0.40;
      }
      
      commSavings = Number(commSavings.toFixed(2));
      
      // Update badge in HTML
      const card = document.getElementById(`card-${id}`);
      if (card) {
        const badge = card.querySelector('.reduction-badge');
        if (badge) {
          badge.textContent = `-${commSavings.toFixed(2)} Tons CO2e`;
        }
      }
      
      // Sync checkbox attribute
      box.setAttribute('data-reduction', commSavings.toString());
      
      if (box.checked) {
        savings += commSavings;
      }
    });
  }
  
  state.totalSavings = Number(savings.toFixed(2));
  const projected = Number(Math.max(0.1, state.emissions.total - state.totalSavings).toFixed(2));
  
  if (elements.commSavingsFootprint) {
    elements.commSavingsFootprint.textContent = `${state.totalSavings.toFixed(1)} Tons`;
  }
  if (elements.commProjectedFootprint) {
    elements.commProjectedFootprint.textContent = `${projected.toFixed(1)} Tons`;
  }
  
  // Praise Banner text
  if (elements.commitmentSummaryPraise) {
    if (state.totalSavings === 0) {
      elements.commitmentSummaryPraise.innerHTML = "Select commitments to start saving carbon. Make commitments to see your ranking improve!";
    } else if (projected <= 2.0) {
      elements.commitmentSummaryPraise.innerHTML = "<strong>Incredible!</strong> Your commitments bring your projected footprint below the 2-ton Paris Target. You are a carbon hero!";
    } else {
      elements.commitmentSummaryPraise.innerHTML = `Great job! You committed to saving <strong>${state.totalSavings.toFixed(1)} Tons</strong>, reducing your footprint by ${Math.round((state.totalSavings / state.emissions.total) * 100)}%!`;
    }
  }
  
  // Update Commitments Chart
  if (charts.savings) {
    charts.savings.data.datasets[0].data = [
      state.emissions.total,
      state.totalSavings,
      projected
    ];
    charts.savings.update();
  }
}

// -------------------------------------------------------------
// AI SIMULATED RESPONSE ENGINE
// -------------------------------------------------------------
const simulatedResponses = {
  transit: `<h5>AI Insights: Transit Footprint Mitigation</h5>
            <p>Your current calculations indicate your transportation emissions are substantial. Here is an actionable roadmap based on your profile:</p>
            <ul>
              <li><strong>Public Transit Offset:</strong> Increasing your annual public transit usage directly displaces high-carbon driving miles.</li>
              <li><strong>Engine Impact:</strong> Transitioning from Hybrid/Gasoline to a Fully Electric Vehicle (EV) will slash your car footprint by up to <strong>80%</strong>.</li>
              <li><strong>Work-From-Home (Remote):</strong> Arranging to work from home just 1 day per week removes vehicle commute times, yielding immediate carbon credits.</li>
            </ul>`,
  energy: `<h5>AI Insights: Optimizing Residential Energy Use</h5>
           <p>Home energy represents a significant component of your carbon profile. Below are targeted home energy suggestions:</p>
           <ul>
             <li><strong>Clean Grid Transition:</strong> Increasing your clean energy mix through renewable utility purchasing programs directly offsets fossil grid loads.</li>
             <li><strong>Smart Heating Practices:</strong> Lowering your winter heating thermostat setting by 2-3°F offers immediate savings on gas and grid power utility bills.</li>
             <li><strong>Smart Plugs & LEDs:</strong> Vampire loads represent up to 10% of standard home bills. Utilizing smart power strips is a zero-effort fix.</li>
           </ul>`,
  diet: `<h5>AI Insights: Dietary Carbon Optimization</h5>
         <p>Food selection has one of the highest daily environmental leverage coordinates. Recommendations to reduce agricultural emissions:</p>
         <ul>
           <li><strong>Beef Reductions:</strong> Transitioning from heavy meat to vegan or vegetarian options reduces diet emissions by up to <strong>1.5 Tons of CO<sub>2</sub>e/year</strong>.</li>
           <li><strong>Diverting Waste:</strong> Discarded food rotting in landfills releases methane. Utilizing compost programs redirects organics and prevents landfill decay.</li>
           <li><strong>Local Logistics:</strong> Buying local crops reduces transport refrigeration miles, neutralizing transit chains.</li>
         </ul>`,
  lifestyle: `<h5>AI Insights: Lifestyle & Consumer Carbon Reduction</h5>
              <p>Your consumer habits and waste disposal represent a key component of your carbon footprint. Here is how you can optimize your lifestyle profile:</p>
              <ul>
                <li><strong>Embrace Minimalism:</strong> Shifting from high consumer habits to moderate or minimalist purchasing can save up to <strong>1.2 Tons CO<sub>2</sub>e annually</strong>.</li>
                <li><strong>Zero-Waste Recycling:</strong> Actively recycling paper, plastic, and metal stops waste from going to landfills, saving up to <strong>0.2 Tons annually</strong>.</li>
                <li><strong>Home Composting:</strong> Diverting food scraps to home composting prevents methane emissions from landfill decay.</li>
              </ul>`
};

// -------------------------------------------------------------
// DOM EVENT LISTENERS & INITS
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  // Populate UI elements map
  elements = {
    // Navigation / Tabs
    navItems: document.querySelectorAll('.nav-item'),
    tabContents: document.querySelectorAll('.tab-content'),
    calcTabs: document.querySelectorAll('.calc-tab-btn'),
    calcPanels: document.querySelectorAll('.calc-panel'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    currentDate: document.getElementById('current-date'),
    
    // Dashboard Stats
    totalFootprintVal: document.getElementById('total-footprint-val'),
    footprintLevelBadge: document.getElementById('footprint-level-badge'),
    targetPercentText: document.getElementById('target-percent-text'),
    footprintProgressFill: document.getElementById('footprint-progress-fill'),
    footprintSummaryText: document.getElementById('footprint-summary-text'),
    dashboardTipsList: document.getElementById('dashboard-tips-list'),
    
    // Calculator Inputs & Labels
    inputCarMiles: document.getElementById('input-car-miles'),
    valCarMiles: document.getElementById('val-car-miles'),
    inputFuelType: document.getElementById('input-fuel-type'),
    inputFlights: document.getElementById('input-flights'),
    valFlights: document.getElementById('val-flights'),
    inputTransit: document.getElementById('input-transit'),
    valTransit: document.getElementById('val-transit'),
    
    inputElectricity: document.getElementById('input-electricity'),
    valElectricity: document.getElementById('val-electricity'),
    inputCleanEnergy: document.getElementById('input-clean-energy'),
    valCleanEnergy: document.getElementById('val-clean-energy'),
    inputGas: document.getElementById('input-gas'),
    valGas: document.getElementById('val-gas'),
    inputHouseholdSize: document.getElementById('input-household-size'),
    
    inputDiet: document.getElementById('input-diet'),
    inputFoodWaste: document.getElementById('input-food-waste'),
    inputLocalFood: document.getElementById('input-local-food'),
    
    inputShopping: document.getElementById('input-shopping'),
    recycleRadio: document.getElementsByName('input-recycling'),
    compostRadio: document.getElementsByName('input-composting'),
    
    calcLiveTotal: document.getElementById('calc-live-total'),
    btnSaveCalculator: document.getElementById('btn-save-calculator'),
    
    // Commitments Elements
    commitmentCheckboxes: document.querySelectorAll('.commitment-card input[type="checkbox"]'),
    commStartFootprint: document.getElementById('comm-start-footprint'),
    commSavingsFootprint: document.getElementById('comm-savings-footprint'),
    commProjectedFootprint: document.getElementById('comm-projected-footprint'),
    commitmentSummaryPraise: document.getElementById('commitment-summary-praise'),
    
    // AI Insights Elements
    templateBtns: document.querySelectorAll('.template-btn'),
    aiUserPrompt: document.getElementById('ai-user-prompt'),
    btnSubmitAiQuery: document.getElementById('btn-submit-ai-query'),
    aiResponseContent: document.getElementById('ai-response-content'),
    
    // Offsets Elements
    inputOffsetPct: document.getElementById('input-offset-pct'),
    valOffsetPct: document.getElementById('val-offset-pct'),
    offsetFootprintBase: document.getElementById('offset-footprint-base'),
    offsetFootprintTons: document.getElementById('offset-footprint-tons'),
    offsetFootprintRemain: document.getElementById('offset-footprint-remain'),
    netZeroSeal: document.getElementById('net-zero-seal'),
    
    offsetPurchaseBtns: document.querySelectorAll('.offset-purchase-btn'),
    rforTotalCost: document.querySelector('.rfor-total-cost'),
    windTotalCost: document.querySelector('.wind-total-cost'),
    stoveTotalCost: document.querySelector('.stove-total-cost'),
    rforEquiv: document.getElementById('rfor-equiv'),
    windEquiv: document.getElementById('wind-equiv'),
    stoveEquiv: document.getElementById('stove-equiv'),
    
    impactCo2Saved: document.getElementById('impact-co2-saved'),
    impactTrees: document.getElementById('impact-trees'),
    impactMiles: document.getElementById('impact-miles'),
    impactTrash: document.getElementById('impact-trash'),
    btnClaimCertificate: document.getElementById('btn-claim-certificate'),
    
    // Modal Elements
    certModal: document.getElementById('cert-modal'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    certTonsVal: document.getElementById('cert-tons-val'),
    certDateVal: document.getElementById('cert-date-val'),
    btnPrintCert: document.getElementById('btn-print-cert')
  };

  // Set Current Date
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  if (elements.currentDate) {
    elements.currentDate.textContent = new Date().toLocaleDateString('en-US', options);
  }

  // -------------------------------------------------------------
  // THEME SWITCHER
  // -------------------------------------------------------------
  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.addEventListener('click', () => {
      document.body.classList.toggle('light-theme');
      const isLight = document.body.classList.contains('light-theme');
      elements.themeToggleBtn.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
      updateChartsThemes(isLight);
    });
  }

  // -------------------------------------------------------------
  // TABS & ROUTING
  // -------------------------------------------------------------
  elements.navItems.forEach(item => {
    item.addEventListener('click', () => {
      elements.navItems.forEach(nav => nav.classList.remove('active'));
      elements.tabContents.forEach(content => content.classList.remove('active-content'));
      
      item.classList.add('active');
      const targetTab = item.getAttribute('data-tab');
      const targetPanel = document.getElementById(`tab-${targetTab}`);
      if (targetPanel) targetPanel.classList.add('active-content');
      
      // Update charts on tab render to avoid width/height rendering issues
      if (targetTab === 'dashboard') {
        if (charts.breakdown) charts.breakdown.update();
        if (charts.benchmark) charts.benchmark.update();
      } else if (targetTab === 'commitments') {
        if (charts.savings) charts.savings.update();
      }
    });
  });

  // Calculator Sub-tabs
  elements.calcTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.calcTabs.forEach(t => t.classList.remove('active'));
      elements.calcPanels.forEach(p => p.classList.remove('active-panel'));
      
      tab.classList.add('active');
      const targetPanelName = tab.getAttribute('data-calc-tab');
      const targetPanel = document.getElementById(`calc-${targetPanelName}`);
      if (targetPanel) targetPanel.classList.add('active-panel');
    });
  });

  // -------------------------------------------------------------
  // CALCULATOR INPUT LISTENERS
  // -------------------------------------------------------------
  
  if (elements.inputCarMiles) {
    elements.inputCarMiles.addEventListener('input', (e) => {
      state.carMiles = parseInt(e.target.value) || 0;
      if (elements.valCarMiles) elements.valCarMiles.textContent = state.carMiles.toLocaleString();
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputFuelType) {
    elements.inputFuelType.addEventListener('change', (e) => {
      state.fuelType = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputFlights) {
    elements.inputFlights.addEventListener('input', (e) => {
      state.flights = parseInt(e.target.value) || 0;
      if (elements.valFlights) elements.valFlights.textContent = state.flights;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputTransit) {
    elements.inputTransit.addEventListener('input', (e) => {
      state.transitMilesAnnual = parseInt(e.target.value) || 0;
      if (elements.valTransit) elements.valTransit.textContent = state.transitMilesAnnual.toLocaleString();
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputElectricity) {
    elements.inputElectricity.addEventListener('input', (e) => {
      state.electricityKwhMonthly = parseInt(e.target.value) || 0;
      if (elements.valElectricity) elements.valElectricity.textContent = state.electricityKwhMonthly;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputCleanEnergy) {
    elements.inputCleanEnergy.addEventListener('input', (e) => {
      state.cleanEnergyMix = parseInt(e.target.value) || 0;
      if (elements.valCleanEnergy) elements.valCleanEnergy.textContent = `${state.cleanEnergyMix}%`;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputGas) {
    elements.inputGas.addEventListener('input', (e) => {
      state.gasThermsMonthly = parseInt(e.target.value) || 0;
      if (elements.valGas) elements.valGas.textContent = state.gasThermsMonthly;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputHouseholdSize) {
    elements.inputHouseholdSize.addEventListener('change', (e) => {
      state.householdSize = parseInt(e.target.value) || 1;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputDiet) {
    elements.inputDiet.addEventListener('change', (e) => {
      state.dietType = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputFoodWaste) {
    elements.inputFoodWaste.addEventListener('change', (e) => {
      state.foodWaste = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputLocalFood) {
    elements.inputLocalFood.addEventListener('change', (e) => {
      state.localFood = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  if (elements.inputShopping) {
    elements.inputShopping.addEventListener('change', (e) => {
      state.shoppingHabits = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  }
  
  elements.recycleRadio.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.recycling = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  });
  
  elements.compostRadio.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.composting = e.target.value;
      calculateFootprint();
      updateDashboardUI();
    });
  });

  if (elements.btnSaveCalculator) {
    elements.btnSaveCalculator.addEventListener('click', () => {
      updateDashboardUI();
      updateCommitmentsUI();
      if (elements.navItems[0]) elements.navItems[0].click();
    });
  }

  // Commitments listeners
  elements.commitmentCheckboxes.forEach(box => {
    box.addEventListener('change', () => {
      updateCommitmentsUI();
    });
  });

  // AI Insights listeners
  elements.templateBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const promptText = btn.getAttribute('data-prompt');
      if (elements.aiUserPrompt) elements.aiUserPrompt.value = promptText;
      
      let type = 'transit';
      if (promptText.includes('energy') || promptText.includes('electricity')) type = 'energy';
      if (promptText.includes('diet') || promptText.includes('vegan')) type = 'diet';
      if (promptText.includes('lifestyle') || promptText.includes('shopping') || promptText.includes('recycle')) type = 'lifestyle';
      
      triggerAiSimulation(simulatedResponses[type]);
    });
  });

  if (elements.btnSubmitAiQuery) {
    elements.btnSubmitAiQuery.addEventListener('click', () => {
      if (!elements.aiUserPrompt) return;
      const customText = elements.aiUserPrompt.value.trim();
      if (!customText) return;
      
      const maxCategory = Object.keys(state.emissions)
        .filter(k => k !== 'total')
        .reduce((a, b) => state.emissions[a] > state.emissions[b] ? a : b);
        
      let type = 'transit';
      if (customText.toLowerCase().includes('energy') || customText.toLowerCase().includes('electricity') || customText.toLowerCase().includes('home')) {
        type = 'energy';
      } else if (customText.toLowerCase().includes('diet') || customText.toLowerCase().includes('food') || customText.toLowerCase().includes('vegan')) {
        type = 'diet';
      } else if (customText.toLowerCase().includes('lifestyle') || customText.toLowerCase().includes('shopping') || customText.toLowerCase().includes('recycle')) {
        type = 'lifestyle';
      } else {
        type = maxCategory;
      }
      
      triggerAiSimulation(simulatedResponses[type]);
    });
  }

  function triggerAiSimulation(responseHtml) {
    if (!elements.aiResponseContent) return;
    elements.aiResponseContent.innerHTML = `
      <div class="ai-loading-text">
        <i class="fa-solid fa-circle-notch fa-spin"></i> EcoTrace Advisor is analyzing your calculations...
      </div>
    `;
    
    setTimeout(() => {
      if (elements.aiResponseContent) elements.aiResponseContent.innerHTML = responseHtml;
    }, 1200);
  }

  // Offsets slider listener
  if (elements.inputOffsetPct) {
    elements.inputOffsetPct.addEventListener('input', (e) => {
      state.offsetPercentage = parseInt(e.target.value) || 0;
      if (elements.valOffsetPct) elements.valOffsetPct.textContent = `${state.offsetPercentage}%`;
      updateOffsets();
    });
  }

  // Offset project purchase listeners
  elements.offsetPurchaseBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      state.activeProjectCostPerTon = parseInt(btn.getAttribute('data-cost-ton')) || 10;
      if (elements.certTonsVal) elements.certTonsVal.textContent = state.offsetTons.toFixed(1);
      if (elements.certDateVal) elements.certDateVal.textContent = new Date().toLocaleDateString('en-US', options);
      if (elements.certModal) elements.certModal.classList.add('active');
    });
  });

  if (elements.btnCloseModal) {
    elements.btnCloseModal.addEventListener('click', () => {
      if (elements.certModal) elements.certModal.classList.remove('active');
    });
  }

  if (elements.certModal) {
    elements.certModal.addEventListener('click', (e) => {
      if (e.target === elements.certModal) {
        elements.certModal.classList.remove('active');
      }
    });
  }

  if (elements.btnClaimCertificate) {
    elements.btnClaimCertificate.addEventListener('click', () => {
      if (elements.certTonsVal) elements.certTonsVal.textContent = state.offsetTons.toFixed(1);
      if (elements.certDateVal) elements.certDateVal.textContent = new Date().toLocaleDateString('en-US', options);
      if (elements.certModal) elements.certModal.classList.add('active');
    });
  }

  if (elements.btnPrintCert) {
    elements.btnPrintCert.addEventListener('click', () => {
      alert(`EcoTrace Offset Certificate Download Started:\n- Name: Divyansh Agarwal\n- Tons Offset: ${state.offsetTons} Tons\n- Date: ${new Date().toLocaleDateString()}\n\nThank you for taking positive action to heal the planet!`);
    });
  }

  // -------------------------------------------------------------
  // DYNAMIC CHARTS (CHART.JS)
  // -------------------------------------------------------------
  const breakdownCanvas = document.getElementById('breakdown-chart');
  const benchmarkCanvas = document.getElementById('benchmark-chart');
  const savingsCanvas = document.getElementById('savings-chart');

  if (breakdownCanvas && benchmarkCanvas && savingsCanvas) {
    const chartConfig = {
      breakdown: {
        type: 'doughnut',
        data: {
          labels: ['Transportation', 'Home Energy', 'Food & Diet', 'Lifestyle'],
          datasets: [{
            data: [1.8, 2.2, 2.0, 0.8],
            backgroundColor: ['#00b4d8', '#3a86c8', '#ffb703', '#2ec4b6'],
            borderColor: 'transparent',
            borderWidth: 2,
            hoverOffset: 15
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#d1d5db',
                font: { family: 'Plus Jakarta Sans', size: 12 }
              }
            }
          },
          cutout: '68%'
        }
      },
      
      benchmark: {
        type: 'bar',
        data: {
          labels: ['You', 'Paris Target', 'Global Avg.', 'US Avg.'],
          datasets: [{
            label: 'Tons CO2e / Year',
            data: [6.8, 2.0, 5.0, 16.0],
            backgroundColor: ['#2ec4b6', '#3a86c8', '#ffb703', '#e63946'],
            borderRadius: 8,
            borderWidth: 0,
            barThickness: 28
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } }
            },
            y: {
              grid: { color: 'rgba(156, 163, 175, 0.1)' },
              ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } }
            }
          },
          plugins: {
            legend: { display: false }
          }
        }
      },
      
      savings: {
        type: 'bar',
        data: {
          labels: ['Current Footprint', 'Target Reductions', 'Projected Footprint'],
          datasets: [{
            data: [6.8, 0.0, 6.8],
            backgroundColor: ['#3a86c8', '#ffb703', '#2ec4b6'],
            borderRadius: 8,
            borderWidth: 0,
            barThickness: 32
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } }
            },
            y: {
              grid: { color: 'rgba(156, 163, 175, 0.1)' },
              ticks: { color: '#9ca3af', font: { family: 'Plus Jakarta Sans' } }
            }
          },
          plugins: {
            legend: { display: false }
          }
        }
      }
    };

    charts = {
      breakdown: new Chart(breakdownCanvas.getContext('2d'), chartConfig.breakdown),
      benchmark: new Chart(benchmarkCanvas.getContext('2d'), chartConfig.benchmark),
      savings: new Chart(savingsCanvas.getContext('2d'), chartConfig.savings)
    };
  }

  function updateChartsThemes(isLight) {
    const textColor = isLight ? '#1e293b' : '#d1d5db';
    const gridColor = isLight ? 'rgba(30, 41, 59, 0.08)' : 'rgba(156, 163, 175, 0.1)';
    
    for (let cName in charts) {
      const chart = charts[cName];
      if (!chart) continue;
      if (chart.options.plugins.legend && chart.options.plugins.legend.labels) {
        chart.options.plugins.legend.labels.color = textColor;
      }
      if (chart.options.scales) {
        if (chart.options.scales.x) {
          chart.options.scales.x.ticks.color = textColor;
          chart.options.scales.x.grid.color = gridColor;
        }
        if (chart.options.scales.y) {
          chart.options.scales.y.ticks.color = textColor;
          chart.options.scales.y.grid.color = gridColor;
        }
      }
      chart.update();
    }
  }

  // -------------------------------------------------------------
  // INITIAL RUN
  // -------------------------------------------------------------
  calculateFootprint();
  updateDashboardUI();
  updateCommitmentsUI();
});

// -------------------------------------------------------------
// NODE TESTING ENVIRONMENT EXPORTS
// -------------------------------------------------------------
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state,
    coefficients,
    elements,
    calculateFootprint,
    updateOffsets,
    updateDashboardUI,
    updateCommitmentsUI,
    simulatedResponses
  };
}
