// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest';

// Require the JS module
const {
  state,
  coefficients,
  elements,
  calculateFootprint,
  updateOffsets,
  updateCommitmentsUI,
  simulatedResponses
} = require('./app.js');

describe('EcoTrace Carbon Footprint Platform Tests', () => {
  beforeEach(() => {
    // Reset state to default values
    state.carMiles = 5000;
    state.fuelType = 'hybrid';
    state.flights = 10;
    state.transitMilesAnnual = 1000;
    state.electricityKwhMonthly = 500;
    state.cleanEnergyMix = 0;
    state.gasThermsMonthly = 30;
    state.householdSize = 1;
    state.dietType = 'average';
    state.foodWaste = 'medium';
    state.localFood = 'rarely';
    state.shoppingHabits = 'average';
    state.recycling = 'yes';
    state.composting = 'no';
    state.offsetPercentage = 50;
    state.activeProjectCostPerTon = 10;

    // Reset emissions
    state.emissions = {
      transport: 0,
      energy: 0,
      food: 0,
      lifestyle: 0,
      total: 0
    };
    state.totalSavings = 0;
  });

  describe('Emission Coefficients', () => {
    it('should match standard coefficients specified in README', () => {
      expect(coefficients.car.gasoline).toBe(0.00041);
      expect(coefficients.car.diesel).toBe(0.00045);
      expect(coefficients.car.hybrid).toBe(0.00021);
      expect(coefficients.car.ev).toBe(0.00008);
      
      expect(coefficients.flightHour).toBe(0.14);
      expect(coefficients.transitMile).toBe(0.00005);
      expect(coefficients.electricityKwh).toBe(0.00038);
      expect(coefficients.gasTheme).toBe(undefined); // in code it is gasTherm
      expect(coefficients.gasTherm).toBe(0.0053);
    });
  });

  describe('Footprint Calculations', () => {
    it('should calculate transport emissions correctly', () => {
      // 5000 miles in hybrid (5000 * 0.00021 = 1.05)
      // 10 flights (10 * 0.14 = 1.40)
      // 1000 transit miles (1000 * 0.00005 = 0.05)
      // Total = 1.05 + 1.40 + 0.05 = 2.50
      calculateFootprint();
      expect(state.emissions.transport).toBe(2.50);
    });

    it('should calculate home energy emissions correctly', () => {
      // 500 kWh/month -> 6000 kWh/year * 0.00038 = 2.28
      // 30 therms/month -> 360 therms/year * 0.0053 = 1.908
      // Household size 1 -> (2.28 + 1.908) / 1 = 4.19
      calculateFootprint();
      expect(state.emissions.energy).toBe(4.19);
    });

    it('should apply clean energy mix correctly', () => {
      state.cleanEnergyMix = 50; // 50% clean energy
      // Net electricity = 3000 kWh * 0.00038 = 1.14
      // Gas emissions = 1.908
      // Total energy = 1.14 + 1.908 = 3.05
      calculateFootprint();
      expect(state.emissions.energy).toBe(3.05);
    });

    it('should divide shared utilities by household size', () => {
      state.householdSize = 2;
      // Total energy emissions = 2.28 + 1.908 = 4.188
      // Divided by 2 = 2.094 (rounded to 2.09)
      calculateFootprint();
      expect(state.emissions.energy).toBe(2.09);
    });

    it('should calculate food emissions correctly', () => {
      // Diet: average (2.4) + waste: medium (0.25) + local: rarely (0.2) = 2.85
      calculateFootprint();
      expect(state.emissions.food).toBe(2.85);
    });

    it('should calculate lifestyle emissions correctly', () => {
      // Shopping: average (0.7) + recycling: yes (-0.15) + compost: no (0.02) = 0.57
      calculateFootprint();
      expect(state.emissions.lifestyle).toBe(0.57);
    });

    it('should calculate total footprint correctly', () => {
      // 2.50 (transport) + 4.19 (energy) + 2.85 (food) + 0.57 (lifestyle) = 10.11
      calculateFootprint();
      expect(state.emissions.total).toBe(10.11);
    });
  });

  describe('Carbon Offsets', () => {
    it('should compute offset tons and remaining tons correctly', () => {
      calculateFootprint(); // total = 10.11
      state.offsetPercentage = 60;
      updateOffsets();
      
      // offsetTons = 10.11 * 0.6 = 6.07
      // remainingTons = 10.11 - 6.07 = 4.04
      expect(state.offsetTons).toBe(6.07);
      expect(state.remainingTons).toBe(4.04);
    });
  });

  describe('UI Updates Integration with happy-dom', () => {
    beforeEach(() => {
      // Setup minimal mock DOM
      document.body.innerHTML = `
        <div id="calc-live-total">0</div>
        <div id="offset-footprint-base">0</div>
        <div id="offset-footprint-tons">0</div>
        <div id="offset-footprint-remain">0</div>
        <div id="net-zero-seal" style="display: none;"></div>
        <div class="rfor-total-cost">0</div>
        <div class="wind-total-cost">0</div>
        <div class="stove-total-cost">0</div>
        <div id="rfor-equiv"></div>
        <div id="wind-equiv"></div>
        <div id="stove-equiv"></div>
        <div id="impact-co2-saved"></div>
        <div id="impact-trees"></div>
        <div id="impact-miles"></div>
        <div id="impact-trash"></div>
        
        <!-- Commitments -->
        <div id="comm-start-footprint"></div>
        <div id="comm-savings-footprint"></div>
        <div id="comm-projected-footprint"></div>
        <div id="commitment-summary-praise"></div>
        
        <div class="commitment-card" id="card-comm-led">
          <input type="checkbox" id="comm-led" data-reduction="0.4">
          <span class="reduction-badge"></span>
        </div>
        <div class="commitment-card" id="card-comm-carfree">
          <input type="checkbox" id="comm-carfree" data-reduction="0.8">
          <span class="reduction-badge"></span>
        </div>
      `;

      // Re-populate elements map for the DOM updates
      Object.assign(elements, {
        calcLiveTotal: document.getElementById('calc-live-total'),
        offsetFootprintBase: document.getElementById('offset-footprint-base'),
        offsetFootprintTons: document.getElementById('offset-footprint-tons'),
        offsetFootprintRemain: document.getElementById('offset-footprint-remain'),
        netZeroSeal: document.getElementById('net-zero-seal'),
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
        
        commStartFootprint: document.getElementById('comm-start-footprint'),
        commSavingsFootprint: document.getElementById('comm-savings-footprint'),
        commProjectedFootprint: document.getElementById('comm-projected-footprint'),
        commitmentSummaryPraise: document.getElementById('commitment-summary-praise'),
        commitmentCheckboxes: document.querySelectorAll('.commitment-card input[type="checkbox"]')
      });
    });

    it('should update DOM elements on calculateFootprint', () => {
      calculateFootprint();
      expect(document.getElementById('calc-live-total').textContent).toBe('10.1');
      expect(document.getElementById('offset-footprint-base').textContent).toBe('10.1 Tons');
      expect(document.getElementById('offset-footprint-tons').textContent).toBe('5.0 Tons');
      expect(document.getElementById('offset-footprint-remain').textContent).toBe('5.1 Tons');
    });

    it('should handle net zero seal visibility on 100% offset', () => {
      state.offsetPercentage = 100;
      calculateFootprint();
      expect(document.getElementById('net-zero-seal').style.display).toBe('flex');
    });

    it('should calculate dynamic commitments reductions based on state', () => {
      calculateFootprint(); // total = 10.11, electricityEmissions = 2.28, carEmissions = 1.05
      
      const ledBox = document.getElementById('comm-led');
      const carfreeBox = document.getElementById('comm-carfree');
      
      ledBox.checked = true;
      carfreeBox.checked = true;
      
      updateCommitmentsUI();
      
      // LED dynamic savings = 2.28 * 0.10 = 0.228 -> 0.23 Tons
      // Car-free dynamic savings = 1.05 / 7 = 0.15 Tons
      // Total savings = 0.23 + 0.15 = 0.38 Tons
      // Projected footprint = 10.11 - 0.38 = 9.73 Tons
      expect(state.totalSavings).toBe(0.38);
      expect(document.getElementById('comm-savings-footprint').textContent).toBe('0.4 Tons');
      expect(document.getElementById('comm-projected-footprint').textContent).toBe('9.7 Tons');
      
      // Check that data-reduction attribute was updated dynamically
      expect(ledBox.getAttribute('data-reduction')).toBe('0.23');
      expect(carfreeBox.getAttribute('data-reduction')).toBe('0.15');
      
      // Check that HTML badge text was updated
      expect(document.querySelector('#card-comm-led .reduction-badge').textContent).toBe('-0.23 Tons CO2e');
      expect(document.querySelector('#card-comm-carfree .reduction-badge').textContent).toBe('-0.15 Tons CO2e');
    });
  });
});
