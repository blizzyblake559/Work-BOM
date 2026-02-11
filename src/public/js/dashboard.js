// State
let priceData = null;
let selectedMaterial = 'carbon_steel';
let expandedGauges = new Set();

// --- Init ---
document.addEventListener('DOMContentLoaded', loadPrices);

async function loadPrices() {
  showLoading(true);
  try {
    const res = await fetch('/api/prices');
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    priceData = data;
    renderHeader(data);
    renderPricingTable();
    renderCommodityPanel(data);
    loadMarkupSettings();
    loadHistory();
    showLoading(false);
    showTab('pricing');
  } catch (err) {
    showLoading(false);
    showToast('Failed to load prices: ' + err.message, true);
  }
}

async function refreshPrices() {
  const btn = document.getElementById('btn-refresh');
  btn.disabled = true;
  btn.textContent = 'Refreshing...';
  try {
    const res = await fetch('/api/prices/refresh', { method: 'POST' });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    priceData = data;
    renderHeader(data);
    renderPricingTable();
    renderCommodityPanel(data);
    showToast('Prices refreshed successfully');
  } catch (err) {
    showToast('Refresh failed: ' + err.message, true);
  }
  btn.disabled = false;
  btn.textContent = 'Refresh Prices';
}

// --- Header ---
function renderHeader(data) {
  const sourceEl = document.getElementById('source-info');
  const updatedEl = document.getElementById('last-updated');

  const confidence = data.confidence || 'low';
  sourceEl.innerHTML = `
    <span class="source-badge ${confidence}">
      <span class="source-dot"></span>
      ${capitalize(confidence)} confidence
    </span>
    <span style="margin-left:0.5rem; font-size:0.75rem;">${data.commoditySourceDetail || ''}</span>
  `;

  if (data.lastFetched) {
    const d = new Date(data.lastFetched);
    updatedEl.textContent = 'Updated: ' + d.toLocaleDateString() + ' ' + d.toLocaleTimeString();
  }
}

// --- Tabs ---
function switchTab(tabId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`.tab[data-tab="${tabId}"]`).classList.add('active');
  showTab(tabId);
}

function showTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(tc => tc.style.display = 'none');
  const el = document.getElementById('tab-' + tabId);
  if (el) el.style.display = 'block';
}

function showLoading(show) {
  document.getElementById('loading').style.display = show ? 'block' : 'none';
}

// --- Material selector ---
function selectMaterial(materialId) {
  selectedMaterial = materialId;
  document.querySelectorAll('[id^="btn-mat-"]').forEach(b => {
    b.classList.remove('btn-primary');
  });
  document.getElementById('btn-mat-' + materialId).classList.add('btn-primary');
  expandedGauges.clear();
  renderPricingTable();
}

// --- Pricing table ---
function renderPricingTable() {
  if (!priceData) return;
  const container = document.getElementById('pricing-tables');
  const summary = priceData.summary[selectedMaterial];
  if (!summary) {
    container.innerHTML = '<p style="color:var(--text-muted);">No data available.</p>';
    return;
  }

  let html = '';

  // Build one table per form type
  const forms = ['sheet', 'plate', 'bar', 'tube'];

  for (const formId of forms) {
    html += `<div class="card">
      <div class="card-header">
        <h2>${getFormName(formId)}</h2>
      </div>
      <div class="card-body" style="padding:0; overflow-x:auto;">
        <table class="price-table">
          <thead>
            <tr>
              <th>Grade</th>
              <th>Description</th>
              <th>Cost ($/lb)</th>
              <th>Markup</th>
              <th>Sell ($/lb)</th>
              <th></th>
              <th></th>
            </tr>
          </thead>
          <tbody>`;

    for (const [gradeId, gradeData] of Object.entries(summary.grades)) {
      const formData = gradeData.forms[formId];
      if (!formData) continue;

      const key = `${selectedMaterial}_${gradeId}_${formId}`;
      const hasGauges = formData.gauges && formData.gauges.length > 0;
      const isExpanded = expandedGauges.has(key);

      html += `
        <tr>
          <td><strong>${gradeData.name}</strong></td>
          <td style="color:var(--text-muted);">${gradeData.description}</td>
          <td class="price-cost ${formData.isOverride ? 'price-override' : ''}">
            $${formData.costPerLb.toFixed(4)}
            ${formData.isOverride ? '<span class="override-badge">OVERRIDE</span>' : ''}
          </td>
          <td style="color:var(--text-muted);">${formData.markupPct}%</td>
          <td class="price-sell">$${formData.sellPricePerLb.toFixed(4)}</td>
          <td>
            ${hasGauges ? `<span class="gauge-toggle" onclick="toggleGauges('${key}')">${isExpanded ? 'Hide' : 'Show'} gauges</span>` : ''}
          </td>
          <td>
            <span class="gauge-toggle" onclick="openOverrideModal('${key}', '${gradeData.name} ${formData.name}', ${formData.costPerLb})">Override</span>
          </td>
        </tr>`;

      // Gauge sub-rows
      if (hasGauges && isExpanded) {
        for (const g of formData.gauges) {
          html += `
            <tr class="gauge-rows">
              <td>${g.label}</td>
              <td style="color:var(--text-dim);">${g.thickness}" thick | x${g.thicknessMultiplier.toFixed(2)} adj</td>
              <td class="price-cost">$${g.costPerLb.toFixed(4)}</td>
              <td></td>
              <td class="price-sell">$${g.sellPricePerLb.toFixed(4)}</td>
              <td></td>
              <td></td>
            </tr>`;
        }
      }
    }

    html += `</tbody></table></div></div>`;
  }

  container.innerHTML = html;
}

function toggleGauges(key) {
  if (expandedGauges.has(key)) {
    expandedGauges.delete(key);
  } else {
    expandedGauges.add(key);
  }
  renderPricingTable();
}

function getFormName(formId) {
  const names = { sheet: 'Sheet', plate: 'Plate', bar: 'Bar / Flat Stock', tube: 'Tube / Pipe' };
  return names[formId] || formId;
}

// --- Override modal ---
function openOverrideModal(key, productName, currentPrice) {
  document.getElementById('override-key').value = key;
  document.getElementById('override-product').textContent = productName;
  document.getElementById('override-price').value = currentPrice;
  document.getElementById('override-modal').classList.remove('hidden');
}

function closeOverrideModal() {
  document.getElementById('override-modal').classList.add('hidden');
}

async function saveOverride() {
  const key = document.getElementById('override-key').value;
  const price = parseFloat(document.getElementById('override-price').value);
  if (isNaN(price) || price <= 0) {
    showToast('Enter a valid price', true);
    return;
  }
  try {
    const res = await fetch('/api/overrides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, pricePerLb: price }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    closeOverrideModal();
    showToast('Price override saved');
    await loadPrices();
  } catch (err) {
    showToast('Failed to save override: ' + err.message, true);
  }
}

async function removeOverride() {
  const key = document.getElementById('override-key').value;
  try {
    const res = await fetch('/api/overrides/' + key, { method: 'DELETE' });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    closeOverrideModal();
    showToast('Override removed');
    await loadPrices();
  } catch (err) {
    showToast('Failed to remove override: ' + err.message, true);
  }
}

// --- Commodity panel ---
function renderCommodityPanel() {
  const commodityFields = [
    { key: 'hrc_per_lb', label: 'Hot Rolled Coil (HRC)', unit: '$/lb', placeholder: '0.38' },
    { key: 'crc_per_lb', label: 'Cold Rolled Coil (CRC)', unit: '$/lb', placeholder: '0.48' },
    { key: 'nickel_per_lb', label: 'Nickel', unit: '$/lb', placeholder: '7.50' },
    { key: 'chromium_per_lb', label: 'Chromium (Ferrochrome)', unit: '$/lb', placeholder: '1.80' },
    { key: 'molybdenum_per_lb', label: 'Molybdenum', unit: '$/lb', placeholder: '20.00' },
    { key: 'stainless_304_base_per_lb', label: 'Stainless 304 Base', unit: '$/lb', placeholder: '1.35' },
  ];

  // Editable inputs
  const inputsHtml = commodityFields.map(f => `
    <div class="setting-group">
      <label>${f.label}</label>
      <input type="number" id="commodity-${f.key}" min="0" step="0.01"
             placeholder="${f.placeholder} ${f.unit}">
      <div class="hint">${f.unit} — leave blank to keep current value</div>
    </div>
  `).join('');
  document.getElementById('commodity-inputs').innerHTML = inputsHtml;

  // Display current values
  renderCommodityDisplay();
}

function renderCommodityDisplay() {
  if (!priceData) return;
  const displayEl = document.getElementById('commodity-display');

  const items = [
    { label: 'Carbon Steel Base (A36)', value: priceData.prices?.carbon_steel_a36_sheet?.basePricePerLb, unit: '$/lb' },
    { label: 'Carbon Steel Sheet (A36)', value: priceData.prices?.carbon_steel_a36_sheet?.costPerLb, unit: '$/lb' },
    { label: 'Stainless 304 Base', value: priceData.prices?.stainless_steel_304_sheet?.basePricePerLb, unit: '$/lb' },
    { label: 'Stainless 304 Sheet', value: priceData.prices?.stainless_steel_304_sheet?.costPerLb, unit: '$/lb' },
    { label: 'Stainless 316 Base', value: priceData.prices?.stainless_steel_316_sheet?.basePricePerLb, unit: '$/lb' },
    { label: 'Data Source', value: priceData.commoditySourceDetail || priceData.commoditySource, unit: '' },
  ];

  displayEl.innerHTML = items.map(item => `
    <div class="commodity-item">
      <div class="label">${item.label}</div>
      <div class="value">${typeof item.value === 'number' ? '$' + item.value.toFixed(4) : (item.value || 'N/A')}
        ${item.unit && typeof item.value === 'number' ? `<span class="unit">${item.unit}</span>` : ''}
      </div>
    </div>
  `).join('');
}

async function saveCommodityPrices() {
  const fields = ['hrc_per_lb', 'crc_per_lb', 'nickel_per_lb', 'chromium_per_lb', 'molybdenum_per_lb', 'stainless_304_base_per_lb'];
  const body = {};
  let hasValue = false;
  for (const f of fields) {
    const val = parseFloat(document.getElementById('commodity-' + f).value);
    if (!isNaN(val) && val > 0) {
      body[f] = val;
      hasValue = true;
    }
  }
  if (!hasValue) {
    showToast('Enter at least one commodity price', true);
    return;
  }
  try {
    const res = await fetch('/api/commodity-prices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    showToast('Commodity prices updated — recalculating all prices...');
    await loadPrices();
  } catch (err) {
    showToast('Failed: ' + err.message, true);
  }
}

// --- Markup settings ---
async function loadMarkupSettings() {
  try {
    const res = await fetch('/api/markups');
    const data = await res.json();
    if (data.success && data.markups) {
      document.getElementById('markup-carbon').value = data.markups.carbon_steel ?? 25;
      document.getElementById('markup-stainless').value = data.markups.stainless_steel ?? 30;
    }
  } catch { /* use defaults */ }
}

async function saveMarkups() {
  const carbon = parseFloat(document.getElementById('markup-carbon').value);
  const stainless = parseFloat(document.getElementById('markup-stainless').value);
  if (isNaN(carbon) || isNaN(stainless)) {
    showToast('Enter valid markup percentages', true);
    return;
  }
  try {
    const res = await fetch('/api/markups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ carbon_steel: carbon, stainless_steel: stainless }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    showToast('Markups saved — recalculating prices...');
    await loadPrices();
  } catch (err) {
    showToast('Failed: ' + err.message, true);
  }
}

// --- Price history chart ---
async function loadHistory() {
  try {
    const res = await fetch('/api/history');
    const data = await res.json();
    if (!data.success) return;

    renderChart('chart-carbon', 'chart-carbon-labels', data.history, 'carbon_sheet_a36');
    renderChart('chart-stainless', 'chart-stainless-labels', data.history, 'stainless_sheet_304');
  } catch { /* ignore */ }
}

function renderChart(containerId, labelsId, entries, field) {
  const container = document.getElementById(containerId);
  const labelsEl = document.getElementById(labelsId);

  if (!entries || entries.length === 0) {
    container.innerHTML = '<p style="color:var(--text-dim); text-align:center; width:100%; align-self:center;">No history yet. Prices are recorded each time they are refreshed.</p>';
    labelsEl.innerHTML = '';
    return;
  }

  const values = entries.map(e => e[field] || 0).filter(v => v > 0);
  if (values.length === 0) {
    container.innerHTML = '<p style="color:var(--text-dim); text-align:center; width:100%; align-self:center;">No data for this metric.</p>';
    return;
  }

  const max = Math.max(...values);
  const min = Math.min(...values) * 0.8;
  const range = max - min || 1;

  container.innerHTML = values.map((v, i) => {
    const height = ((v - min) / range) * 100;
    const date = entries[i].timestamp ? new Date(entries[i].timestamp).toLocaleDateString() : '';
    return `<div class="chart-bar" style="height:${Math.max(height, 2)}%;" title="$${v.toFixed(4)} — ${date}"></div>`;
  }).join('');

  if (entries.length > 1) {
    const first = entries[0].timestamp ? new Date(entries[0].timestamp).toLocaleDateString() : '';
    const last = entries[entries.length - 1].timestamp ? new Date(entries[entries.length - 1].timestamp).toLocaleDateString() : '';
    labelsEl.innerHTML = `<span>${first}</span><span>${last}</span>`;
  }
}

// --- Toast ---
function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => { el.className = 'toast'; }, 3000);
}

// --- Helpers ---
function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
