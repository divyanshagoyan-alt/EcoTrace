// EcoTrace Carbon Footprint Platform Logic

document.addEventListener('DOMContentLoaded', () => {
  
  // -------------------------------------------------------------
  // STATE MANAGEMENT & EMISSION COEFFICIENTS
  // -------------------------------------------------------------
  const state = {
    // Calculator inputs
    carMiles: 5000,
    fuelType: 'hybrid',
    flights: 10,
    transit: 20,
    electricityBill: 80,
    cleanEnergyMix: 20,
    gasBill: 40,
    householdSize: 2,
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
      gasoline: 0.00041,  // Tons CO2 per mile (24 mpg average)
      diesel: 0.00045,    // Tons CO2 per mile
      hybrid: 0.00021,    // Tons CO2 per mile (45 mpg average)
      ev: 0.00008         // Tons CO2 per mile (indirect grid emissions)
    },
    flightHour: 0.14,     // Tons CO2 per flight hour
    transitMile: 0.00005, // Tons CO2 per public transit mile
    
    electricityKwh: 0.00038, // Tons CO2 per kWh
    gasTherm: 0.0053,        // Tons CO2 per therm
    
    // Average monthly cost to energy conversion
    costPerKwh: 0.16,  // $0.16 per kWh
    costPerTherm: 1.25, // $1.25 per therm
    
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

  // -------------------------------------------------------------
  // UI SELECTORS
  // -------------------------------------------------------------
  const elements = {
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
  elements.currentDate.textContent = new Date().toLocaleDateString('en-US', options);

  // -------------------------------------------------------------
  // THEME SWITCHER
  // -------------------------------------------------------------
  elements.themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    const isLight = document.body.classList.contains('light-theme');
    elements.themeToggleBtn.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    updateChartsThemes(isLight);
  });

  // -------------------------------------------------------------
  // TABS & ROUTING
  // -------------------------------------------------------------
  elements.navItems.forEach(item => {
    item.addEventListener('click', () => {
      elements.navItems.forEach(nav => nav.classList.remove('active'));
      elements.tabContents.forEach(content => content.classList.remove('active-content'));
      
      item.classList.add('active');
      const targetTab = item.getAttribute('data-tab');
      document.getElementById(`tab-${targetTab}`).classList.add('active-content');
      
      // Update charts on tab render to avoid width/height rendering issues
      if (targetTab === 'dashboard') {
        charts.breakdown.update();
        charts.benchmark.update();
      } else if (targetTab === 'commitments') {
        charts.savings.update();
      }
    });
  });

  // Calculator Sub-tabs
  elements.calcTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      elements.calcTabs.forEach(t => t.classList.remove('active'));
      elements.calcPanels.forEach(p => p.classList.remove('active-panel'));
      
      tab.classList.add('active');
      const targetPanel = tab.getAttribute('data-calc-tab');
      document.getElementById(`calc-${targetPanel}`).classList.add('active-panel');
    });
  });

  // -------------------------------------------------------------
  // CALCULATION LOGIC
  // -------------------------------------------------------------
  function calculateFootprint() {
    // 1. Transportation
    const carEmissions = state.carMiles * coefficients.car[state.fuelType];
    const flightEmissions = state.flights * coefficients.flightHour;
    const transitEmissions = state.transit * 52 * coefficients.transitMile; // weekly to annual
    state.emissions.transport = Number((carEmissions + flightEmissions + transitEmissions).toFixed(2));
    
    // 2. Home Energy
    const electricityKwh = (state.electricityBill / coefficients.costPerKwh) * 12; // annual
    const greenOffset = electricityKwh * (state.cleanEnergyMix / 100);
    const netElectricityKwh = electricityKwh - greenOffset;
    const electricityEmissions = netElectricityKwh * coefficients.electricityKwh;
    
    const gasTherms = (state.gasBill / coefficients.costPerTherm) * 12; // annual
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
    elements.calcLiveTotal.textContent = state.emissions.total.toFixed(1);
    
    // Trigger dependent calculations
    updateOffsets();
  }

  function updateOffsets() {
    const rawVal = state.emissions.total * (state.offsetPercentage / 100);
    state.offsetTons = Number(rawVal.toFixed(2));
    state.remainingTons = Number((state.emissions.total - state.offsetTons).toFixed(2));
    
    // Update UI elements
    elements.offsetFootprintBase.textContent = `${state.emissions.total.toFixed(1)} Tons`;
    elements.offsetFootprintTons.textContent = `${state.offsetTons.toFixed(1)} Tons`;
    elements.offsetFootprintRemain.textContent = `${state.remainingTons.toFixed(1)} Tons`;
    
    // Net Zero display
    if (state.offsetPercentage === 100) {
      elements.netZeroSeal.style.display = 'flex';
    } else {
      elements.netZeroSeal.style.display = 'none';
    }
    
    // Calculate Project Costs & Equivs
    elements.rforTotalCost.textContent = Math.round(state.offsetTons * 15);
    elements.windTotalCost.textContent = Math.round(state.offsetTons * 10);
    elements.stoveTotalCost.textContent = Math.round(state.offsetTons * 8);
    
    elements.rforEquiv.textContent = `Requires ${Math.round(state.offsetTons * 6)} tree seedlings`;
    elements.windEquiv.textContent = `Funder ${Math.round(state.offsetTons * 1.25 * 10) / 10} MWh grid power`;
    elements.stoveEquiv.textContent = `Saves ${Math.round(state.offsetTons * 0.35 * 10) / 10} wood cords`;
    
    // Climate Impact Stats
    elements.impactCo2Saved.textContent = `${state.offsetTons.toFixed(1)} Tons`;
    elements.impactTrees.textContent = Math.round(state.offsetTons * 5.8 * 10); // ~58 trees offset 1 ton over 10 yrs
    elements.impactMiles.textContent = Math.round(state.offsetTons * 2400).toLocaleString(); // ~2400 miles gas car = 1 ton
    elements.impactTrash.textContent = Math.round(state.offsetTons * 43).toLocaleString(); // ~43 bags recycled = 1 ton
  }

  // -------------------------------------------------------------
  // DYNAMIC CHARTS (CHART.JS)
  // -------------------------------------------------------------
  const chartConfig = {
    breakdown: {
      type: 'doughnut',
      data: {
        labels: ['Transportation', 'Home Energy', 'Food & Diet', 'Lifestyle'],
        datasets: [{
          data: [1.8, 2.2, 2.0, 0.8],
          backgroundColor: [
            '#00b4d8', // Cyan
            '#3a86c8', // Soft Blue
            '#ffb703', // Yellow
            '#2ec4b6'  // Emerald
          ],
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
          backgroundColor: [
            '#2ec4b6', // Emerald
            '#3a86c8', // Soft Blue
            '#ffb703', // Yellow
            '#e63946'  // Red/Danger
          ],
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
          backgroundColor: [
            '#3a86c8', // Soft Blue
            '#ffb703', // Yellow
            '#2ec4b6'  // Emerald
          ],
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

  const chartCanvases = {
    breakdown: document.getElementById('breakdown-chart').getContext('2d'),
    benchmark: document.getElementById('benchmark-chart').getContext('2d'),
    savings: document.getElementById('savings-chart').getContext('2d')
  };

  const charts = {
    breakdown: new Chart(chartCanvases.breakdown, chartConfig.breakdown),
    benchmark: new Chart(chartCanvases.benchmark, chartConfig.benchmark),
    savings: new Chart(chartCanvases.savings, chartConfig.savings)
  };

  function updateChartsThemes(isLight) {
    const textColor = isLight ? '#1e293b' : '#d1d5db';
    const gridColor = isLight ? 'rgba(30, 41, 59, 0.08)' : 'rgba(156, 163, 175, 0.1)';
    
    // Update labels and grid colours
    for (let cName in charts) {
      const chart = charts[cName];
      if (chart.options.plugins.legend) {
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
  // UPDATE DASHBOARD METRICS & BENCHMARKS
  // -------------------------------------------------------------
  function updateDashboardUI() {
    const total = state.emissions.total;
    elements.totalFootprintVal.textContent = total.toFixed(1);
    
    // Threshold and badge updates
    let level = 'Average';
    let badgeClass = 'badge-average';
    if (total <= 3.5) {
      level = 'Eco Leader';
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(46, 196, 182, 0.2)';
      elements.footprintLevelBadge.style.color = '#2ec4b6';
    } else if (total <= 7.0) {
      level = 'Moderate';
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(0, 180, 216, 0.2)';
      elements.footprintLevelBadge.style.color = '#00b4d8';
    } else {
      level = 'High Footprint';
      elements.footprintLevelBadge.className = 'badge';
      elements.footprintLevelBadge.style.backgroundColor = 'rgba(230, 57, 70, 0.2)';
      elements.footprintLevelBadge.style.color = '#e63946';
    }
    elements.footprintLevelBadge.textContent = level;
    
    // Progress relative to Paris Agreement (2 tons)
    const targetPercent = Math.round((total / 2.0) * 100);
    elements.targetPercentText.textContent = `${targetPercent}% of target`;
    
    // Fill gauge (capped at 100 for safety width)
    const progressWidth = Math.min(100, Math.max(5, (2.0 / total) * 100));
    elements.footprintProgressFill.style.width = `${progressWidth}%`;
    if (total <= 2.0) {
      elements.footprintProgressFill.style.background = 'linear-gradient(to right, #2ec4b6, #00b4d8)';
    } else {
      elements.footprintProgressFill.style.background = 'linear-gradient(to right, #ffb703, #e63946)';
    }
    
    // Summary Text
    const nationalAvg = 16.0;
    const diffPct = Math.round(((nationalAvg - total) / nationalAvg) * 100);
    if (diffPct > 0) {
      elements.footprintSummaryText.innerHTML = `Your footprint is <strong>${diffPct}% lower</strong> than the national average (16 tons), but still above the global target.`;
    } else {
      elements.footprintSummaryText.innerHTML = `Your footprint is <strong>${Math.abs(diffPct)}% higher</strong> than the national average. Let's look at reduction options.`;
    }
    
    // Dynamic Improvement Areas List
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
    
    // Update charts data structures
    charts.breakdown.data.datasets[0].data = [
      state.emissions.transport,
      state.emissions.energy,
      state.emissions.food,
      state.emissions.lifestyle
    ];
    charts.breakdown.update();
    
    charts.benchmark.data.datasets[0].data[0] = state.emissions.total;
    charts.benchmark.update();
  }

  // -------------------------------------------------------------
  // CALCULATOR INPUT LISTENERS
  // -------------------------------------------------------------
  
  // Transport inputs
  elements.inputCarMiles.addEventListener('input', (e) => {
    state.carMiles = parseInt(e.target.value);
    elements.valCarMiles.textContent = state.carMiles.toLocaleString();
    calculateFootprint();
  });
  
  elements.inputFuelType.addEventListener('change', (e) => {
    state.fuelType = e.target.value;
    calculateFootprint();
  });
  
  elements.inputFlights.addEventListener('input', (e) => {
    state.flights = parseInt(e.target.value);
    elements.valFlights.textContent = state.flights;
    calculateFootprint();
  });
  
  elements.inputTransit.addEventListener('input', (e) => {
    state.transit = parseInt(e.target.value);
    elements.valTransit.textContent = state.transit;
    calculateFootprint();
  });
  
  // Energy inputs
  elements.inputElectricity.addEventListener('input', (e) => {
    state.electricityBill = parseInt(e.target.value);
    elements.valElectricity.textContent = state.electricityBill;
    calculateFootprint();
  });
  
  elements.inputCleanEnergy.addEventListener('input', (e) => {
    state.cleanEnergyMix = parseInt(e.target.value);
    elements.valCleanEnergy.textContent = `${state.cleanEnergyMix}%`;
    calculateFootprint();
  });
  
  elements.inputGas.addEventListener('input', (e) => {
    state.gasBill = parseInt(e.target.value);
    elements.valGas.textContent = state.gasBill;
    calculateFootprint();
  });
  
  elements.inputHouseholdSize.addEventListener('change', (e) => {
    state.householdSize = parseInt(e.target.value);
    calculateFootprint();
  });
  
  // Food inputs
  elements.inputDiet.addEventListener('change', (e) => {
    state.dietType = e.target.value;
    calculateFootprint();
  });
  
  elements.inputFoodWaste.addEventListener('change', (e) => {
    state.foodWaste = e.target.value;
    calculateFootprint();
  });
  
  elements.inputLocalFood.addEventListener('change', (e) => {
    state.localFood = e.target.value;
    calculateFootprint();
  });
  
  // Lifestyle inputs
  elements.inputShopping.addEventListener('change', (e) => {
    state.shoppingHabits = e.target.value;
    calculateFootprint();
  });
  
  elements.recycleRadio.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.recycling = e.target.value;
      calculateFootprint();
    });
  });
  
  elements.compostRadio.forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.composting = e.target.value;
      calculateFootprint();
    });
  });

  // Save Footprint Button
  elements.btnSaveCalculator.addEventListener('click', () => {
    // Sync dashboard and commitment views
    updateDashboardUI();
    updateCommitmentsUI();
    
    // Switch to Dashboard tab
    elements.navItems[0].click();
  });

  // -------------------------------------------------------------
  // COMMITMENTS CONTROLLER
  // -------------------------------------------------------------
  function updateCommitmentsUI() {
    elements.commStartFootprint.textContent = `${state.emissions.total.toFixed(1)} Tons`;
    
    // Sum active checked boxes
    let savings = 0;
    elements.commitmentCheckboxes.forEach(box => {
      if (box.checked) {
        savings += parseFloat(box.getAttribute('data-reduction'));
      }
    });
    
    state.totalSavings = Number(savings.toFixed(2));
    const projected = Number(Math.max(0.1, state.emissions.total - state.totalSavings).toFixed(2));
    
    elements.commSavingsFootprint.textContent = `${state.totalSavings.toFixed(1)} Tons`;
    elements.commProjectedFootprint.textContent = `${projected.toFixed(1)} Tons`;
    
    // Praise Banner text
    if (state.totalSavings === 0) {
      elements.commitmentSummaryPraise.innerHTML = "Select commitments to start saving carbon. Make commitments to see your ranking improve!";
    } else if (projected <= 2.0) {
      elements.commitmentSummaryPraise.innerHTML = "<strong>Incredible!</strong> Your commitments bring your projected footprint below the 2-ton Paris Target. You are a carbon hero!";
    } else {
      elements.commitmentSummaryPraise.innerHTML = `Great job! You committed to saving <strong>${state.totalSavings.toFixed(1)} Tons</strong>, reducing your footprint by ${Math.round((state.totalSavings / state.emissions.total) * 100)}%!`;
    }
    
    // Update Commitments Chart
    charts.savings.data.datasets[0].data = [
      state.emissions.total,
      state.totalSavings,
      projected
    ];
    charts.savings.update();
  }

  elements.commitmentCheckboxes.forEach(box => {
    box.addEventListener('change', () => {
      updateCommitmentsUI();
    });
  });

  // -------------------------------------------------------------
  // AI SIMULATED RESPONSE ENGINE
  // -------------------------------------------------------------
  const simulatedResponses = {
    transit: `<h5>AI Insights: Transit Footprint Mitigation</h5>
              <p>Your current calculations indicate your transportation emissions are substantial. Here is an actionable roadmap based on your profile:</p>
              <ul>
                <li><strong>Public Transit Offset:</strong> By doubling your weekly public transit usage to 40 miles, you can reduce transport emissions by <strong>0.1 Tons annually</strong>.</li>
                <li><strong>Engine Impact:</strong> If you are planning an upgrade, transitioning from Hybrid to a Fully Electric Vehicle (EV) will slash your car footprint by <strong>60%</strong> (saving up to 0.7 Tons of CO<sub>2</sub>e).</li>
                <li><strong>Work-From-Home (Remote):</strong> Arranging to work from home just 1 day per week removes vehicle commute times, yielding immediate carbon credits.</li>
              </ul>`,
    energy: `<h5>AI Insights: Optimizing Residential Energy Use</h5>
             <p>Home energy represents a significant component of your carbon profile. Below are targeted home energy suggestions:</p>
             <ul>
               <li><strong>Clean Grid Transition:</strong> Increasing your clean energy mix from 20% to 50% through regional renewable energy purchasing programs will drop your personal household energy output by <strong>0.4 Tons CO<sub>2</sub>e</strong>.</li>
               <li><strong>Smart Heating Practices:</strong> Lowering your winter heating thermostat setting by 2-3°F offers immediate savings on gas and grid power utility bills.</li>
               <li><strong>Smart Plugs & LEDs:</strong> Vampire loads (electronics plugged in when off) represent up to 10% of standard home bills. Utilizing smart power strips is a zero-effort fix.</li>
             </ul>`,
    diet: `<h5>AI Insights: Dietary Carbon Optimization</h5>
           <p>Food selection has one of the highest daily environmental leverage coordinates. Recommendations to reduce agricultural emissions:</p>
           <ul>
             <li><strong>Beef Reductions:</strong> A transition from "Average Meat Consumer" to "Low Meat Consumer" saves up to <strong>0.6 Tons of CO<sub>2</sub>e/year</strong>. This is because red meat production requires 15x more agricultural land cover than poultry or grains.</li>
             <li><strong>Diverting Waste:</strong> Discarded food rotting in landfills releases methane. Utilizing compost programs redirects organics and prevents harmful atmospheric decay.</li>
             <li><strong>Local Logistics:</strong> Buying local crops reduces transport refrigeration miles, neutralizing transit chains.</li>
           </ul>`
  };

  elements.templateBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const promptText = btn.getAttribute('data-prompt');
      elements.aiUserPrompt.value = promptText;
      
      // Select appropriate responses
      let type = 'transit';
      if (promptText.includes('energy') || promptText.includes('electricity')) type = 'energy';
      if (promptText.includes('diet') || promptText.includes('vegan')) type = 'diet';
      
      triggerAiSimulation(simulatedResponses[type]);
    });
  });

  elements.btnSubmitAiQuery.addEventListener('click', () => {
    const customText = elements.aiUserPrompt.value.trim();
    if (!customText) return;
    
    // Choose dynamic response based on query text or highest category
    let type = 'transit';
    if (customText.toLowerCase().includes('energy') || customText.toLowerCase().includes('electricity') || customText.toLowerCase().includes('home') || state.emissions.energy > state.emissions.transport) {
      type = 'energy';
    } else if (customText.toLowerCase().includes('diet') || customText.toLowerCase().includes('food') || customText.toLowerCase().includes('vegan') || state.emissions.food > state.emissions.transport) {
      type = 'diet';
    }
    
    triggerAiSimulation(simulatedResponses[type]);
  });

  function triggerAiSimulation(responseHtml) {
    elements.aiResponseContent.innerHTML = `
      <div class="ai-loading-text">
        <i class="fa-solid fa-circle-notch fa-spin"></i> EcoTrace Advisor is analyzing your calculations...
      </div>
    `;
    
    setTimeout(() => {
      elements.aiResponseContent.innerHTML = responseHtml;
    }, 1200);
  }

  // -------------------------------------------------------------
  // OFFSETS LOGIC
  // -------------------------------------------------------------
  elements.inputOffsetPct.addEventListener('input', (e) => {
    state.offsetPercentage = parseInt(e.target.value);
    elements.valOffsetPct.textContent = `${state.offsetPercentage}%`;
    updateOffsets();
  });

  elements.offsetPurchaseBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      state.activeProjectCostPerTon = parseInt(btn.getAttribute('data-cost-ton'));
      
      // Update Certificate text elements
      elements.certTonsVal.textContent = state.offsetTons.toFixed(1);
      
      // Open modal
      elements.certModal.classList.add('active');
    });
  });

  // Modal actions
  elements.btnCloseModal.addEventListener('click', () => {
    elements.certModal.classList.remove('active');
  });

  elements.certModal.addEventListener('click', (e) => {
    if (e.target === elements.certModal) {
      elements.certModal.classList.remove('active');
    }
  });

  elements.btnClaimCertificate.addEventListener('click', () => {
    elements.certTonsVal.textContent = state.offsetTons.toFixed(1);
    elements.certModal.classList.add('active');
  });

  elements.btnPrintCert.addEventListener('click', () => {
    alert(`EcoTrace Offset Certificate Download Started:\n- Name: Divyansh Agarwal\n- Tons Offset: ${state.offsetTons} Tons\n- Date: ${new Date().toLocaleDateString()}\n\nThank you for taking positive action to heal the planet!`);
  });

  // -------------------------------------------------------------
  // INITIAL RUN
  // -------------------------------------------------------------
  calculateFootprint();
  updateDashboardUI();
  updateCommitmentsUI();
});
