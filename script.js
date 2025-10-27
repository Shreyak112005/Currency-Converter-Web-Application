const apiUrl = 'https://v6.exchangerate-api.com/v6/';
const fallbackApiUrl = 'https://api.exchangerate-api.com/v4/latest/';

const currencies = [
  { code: "USD", name: "United States Dollar" },
  { code: "EUR", name: "Euro" },
  { code: "JPY", name: "Japanese Yen" },
  { code: "GBP", name: "British Pound Sterling" },
  { code: "AUD", name: "Australian Dollar" },
  { code: "CAD", name: "Canadian Dollar" },
  { code: "CHF", name: "Swiss Franc" },
  { code: "CNY", name: "Chinese Yuan" },
  { code: "INR", name: "Indian Rupee" },
  { code: "SGD", name: "Singapore Dollar" },
  { code: "NZD", name: "New Zealand Dollar" },
  { code: "KRW", name: "South Korean Won" },
  { code: "SEK", name: "Swedish Krona" },
  { code: "NOK", name: "Norwegian Krone" },
  { code: "DKK", name: "Danish Krone" },
  { code: "RUB", name: "Russian Ruble" },
  { code: "ZAR", name: "South African Rand" },
  { code: "BRL", name: "Brazilian Real" },
  { code: "MXN", name: "Mexican Peso" },
  { code: "AED", name: "United Arab Emirates Dirham" },
  { code: "SAR", name: "Saudi Riyal" },
  { code: "TRY", name: "Turkish Lira" },
  { code: "THB", name: "Thai Baht" },
  { code: "MYR", name: "Malaysian Ringgit" },
  { code: "IDR", name: "Indonesian Rupiah" },
  { code: "HKD", name: "Hong Kong Dollar" },
  { code: "PLN", name: "Polish Zloty" },
  { code: "CZK", name: "Czech Koruna" },
  { code: "HUF", name: "Hungarian Forint" },
  { code: "ILS", name: "Israeli New Shekel" }
];


const fromCurrencySelect = document.getElementById("from-currency");
const toCurrencySelect = document.getElementById("to-currency");
const fromCurrencySearch = document.getElementById("from-currency-search");
const toCurrencySearch = document.getElementById("to-currency-search");
const amountInput = document.getElementById("amount");
const convertButton = document.getElementById("convert-btn");
const resultDiv = document.getElementById("result");
const swapButton = document.getElementById("swap-btn");
const loadingDiv = document.getElementById("loading");
const errorDiv = document.getElementById("error");
const historyList = document.getElementById("history-list");
const clearHistoryButton = document.getElementById("clear-history");
const rateText = document.getElementById("rate-text");
const refreshRateButton = document.getElementById("refresh-rate");
const toggleChartButton = document.getElementById("toggle-chart");
const chartContainer = document.getElementById("chart-container");
const historyChart = document.getElementById("history-chart");

let chart = null;

function initApp() {
  populateCurrencyDropdowns();
  loadConversionHistory();
  setupEventListeners();
  updateRateInfo();
  setTimeout(autoConvertCurrency, 500);
}

function populateCurrencyDropdowns() {
  fromCurrencySelect.innerHTML = '';
  toCurrencySelect.innerHTML = '';

  currencies.forEach(currency => {
    const fromOption = document.createElement("option");
    fromOption.value = currency.code;
    fromOption.textContent = currency.code + " - " + currency.name;
    fromCurrencySelect.appendChild(fromOption);

    const toOption = document.createElement("option");
    toOption.value = currency.code;
    toOption.textContent = currency.code + " - " + currency.name;
    toCurrencySelect.appendChild(toOption);
  });

  // defaults
  fromCurrencySelect.value = "USD";
  toCurrencySelect.value = "EUR";

  // set search inputs display text (this was missing sometimes)
  fromCurrencySearch.value = getCurrencyDisplayText(fromCurrencySelect.value);
  toCurrencySearch.value = getCurrencyDisplayText(toCurrencySelect.value);
}

// ------------------ EVENTS ------------------
function setupEventListeners() {
  convertButton.addEventListener("click", convertCurrency);
  swapButton.addEventListener('click', swapCurrencies);
  clearHistoryButton.addEventListener('click', clearHistory);
  refreshRateButton.addEventListener('click', updateRateInfo);
  toggleChartButton.addEventListener('click', toggleChart);

  // Search & filter
  fromCurrencySearch.addEventListener('input', () => filterCurrencies(fromCurrencySearch, fromCurrencySelect));
  toCurrencySearch.addEventListener('input', () => filterCurrencies(toCurrencySearch, toCurrencySelect));

  // Show dropdown on focus
  fromCurrencySearch.addEventListener('focus', () => showDropdown(fromCurrencySelect));
  toCurrencySearch.addEventListener('focus', () => showDropdown(toCurrencySelect));

  // Use change event for select (works reliably on mobile and desktop)
  fromCurrencySelect.addEventListener('change', () => selectCurrency(fromCurrencySearch, fromCurrencySelect));
  toCurrencySelect.addEventListener('change', () => selectCurrency(toCurrencySearch, toCurrencySelect));

  // Hide dropdowns when clicking outside any searchable-select
  document.addEventListener('click', hideDropdowns);

  // Auto-convert when relevant changes
  fromCurrencySelect.addEventListener('change', autoConvertCurrency);
  toCurrencySelect.addEventListener('change', autoConvertCurrency);
  amountInput.addEventListener('input', autoConvertCurrency);

  // Load history item on click
  historyList.addEventListener('click', loadHistoryItem);
}

// ------------------ DROPDOWNS & SEARCH ------------------
function filterCurrencies(searchInput, selectElement) {
  const filter = searchInput.value.toLowerCase();
  const options = selectElement.getElementsByTagName('option');
  for (let i = 0; i < options.length; i++) {
    const text = options[i].textContent.toLowerCase();
    options[i].style.display = text.includes(filter) ? "" : "none";
  }

  // open if closed and something typed
  if (filter.length > 0) {
    selectElement.parentElement.classList.add('active');
  }
}

function showDropdown(selectElement) {
  // open only the related .searchable-select
  const parent = selectElement.parentElement;
  document.querySelectorAll('.searchable-select').forEach(s => s.classList.remove('active'));
  parent.classList.add('active');
}

function hideDropdowns(event) {
  // if the click/tap isn't inside any searchable-select, close them
  if (!event.target.closest('.searchable-select')) {
    document.querySelectorAll('.searchable-select').forEach(dropdown => dropdown.classList.remove('active'));
  }
}

function selectCurrency(searchInput, selectElement) {
  // set search input to the selected option's text
  const selectedOption = selectElement.options[selectElement.selectedIndex];
  if (selectedOption) {
    searchInput.value = selectedOption.textContent;
    selectElement.parentElement.classList.remove('active');
    autoConvertCurrency();
  }
}

function getCurrencyDisplayText(currencyCode) {
  const currency = currencies.find(c => c.code === currencyCode);
  return currency ? `${currency.code} - ${currency.name}` : currencyCode;
}

// ------------------ SWAP ------------------
function swapCurrencies() {
  const fromValue = fromCurrencySelect.value;
  const toValue = toCurrencySelect.value;

  fromCurrencySelect.value = toValue;
  toCurrencySelect.value = fromValue;

  // Update search inputs
  fromCurrencySearch.value = getCurrencyDisplayText(fromCurrencySelect.value);
  toCurrencySearch.value = getCurrencyDisplayText(toCurrencySelect.value);

  autoConvertCurrency();
}

// ------------------ RATES & CONVERSION ------------------
function updateRateInfo() {
  const fromCurrency = fromCurrencySelect.value;
  const toCurrency = toCurrencySelect.value;

  if (fromCurrency === toCurrency) {
    rateText.textContent = "Current rate: 1.00";
    return;
  }

  // Use fallback API since no API key
  fetch(`${fallbackApiUrl}${fromCurrency}`)
    .then(r => {
      if (!r.ok) throw new Error('Network response was not ok');
      return r.json();
    })
    .then(data => {
      const rate = data.rates[toCurrency];
      if (rate === undefined) {
        rateText.textContent = "Rate unavailable";
        return;
      }
      rateText.textContent = `Current rate: 1 ${fromCurrency} = ${rate.toFixed(4)} ${toCurrency}`;
    })
    .catch(err => {
      rateText.textContent = "Error fetching rate";
      console.error("Error fetching rate:", err);
    });
}

function autoConvertCurrency() {
  const amount = parseFloat(amountInput.value);
  if (isNaN(amount) || amount <= 0) {
    resultDiv.textContent = '';
    updateRateInfo();
    return;
  }

  const fromCurrency = fromCurrencySelect.value;
  const toCurrency = toCurrencySelect.value;

  // Use fallback API since no API key
  fetch(`${fallbackApiUrl}${fromCurrency}`)
    .then(r => {
      if (!r.ok) throw new Error('Network response was not ok');
      return r.json();
    })
    .then(data => {
      const rate = data.rates[toCurrency];
      if (rate === undefined) {
        showError("Rate unavailable for selected currencies");
        return;
      }
      const convertedAmount = amount * rate;
      displayResult(amount, fromCurrency, convertedAmount, toCurrency, rate);
      updateRateInfo();
    })
    .catch(err => {
      showError("Error: " + err.message);
    });
}

function convertCurrency() {
  errorDiv.style.display = 'none';
  const amount = parseFloat(amountInput.value);
  const fromCurrency = fromCurrencySelect.value;
  const toCurrency = toCurrencySelect.value;

  if (isNaN(amount) || amount <= 0) {
    showError("Please enter a valid amount");
    return;
  }

  loadingDiv.style.display = 'flex';
  resultDiv.textContent = '';

  // Use fallback API since no API key
  fetch(`${fallbackApiUrl}${fromCurrency}`)
    .then(r => {
      if (!r.ok) throw new Error('Network response was not ok');
      return r.json();
    })
    .then(data => {
      const rate = data.rates[toCurrency];
      if (rate === undefined) {
        showError("Rate unavailable for selected currencies");
        loadingDiv.style.display = 'none';
        return;
      }
      const convertedAmount = amount * rate;
      displayResult(amount, fromCurrency, convertedAmount, toCurrency, rate);
      updateRateInfo();
      loadingDiv.style.display = 'none';
    })
    .catch(err => {
      showError("Error: " + err.message);
      loadingDiv.style.display = 'none';
    });
}

function displayResult(amount, fromCurrency, convertedAmount, toCurrency, rate) {
  const resultText = `${amount} ${fromCurrency} = ${convertedAmount.toFixed(2)} ${toCurrency}`;
  resultDiv.textContent = resultText;

  addToHistory(amount, fromCurrency, convertedAmount, toCurrency, rate);
}

function showError(message) {
  errorDiv.textContent = message;
  errorDiv.style.display = 'block';
}

// ------------------ HISTORY ------------------
function getCurrencyName(currencyCode) {
  const currency = currencies.find(c => c.code === currencyCode);
  return currency ? currency.name : currencyCode;
}

function addToHistory(amount, fromCurrency, convertedAmount, toCurrency, rate) {
  const conversion = {
    amount: amount,
    fromCurrency: fromCurrency,
    toCurrency: toCurrency,
    result: convertedAmount.toFixed(2),
    rate: rate,
    timestamp: new Date().toLocaleString()
  };

  let conversionHistory = JSON.parse(localStorage.getItem('conversionHistory')) || [];

  // avoid duplicates (same amount + same pair)
  const isDuplicate = conversionHistory.some(item =>
    item.amount === conversion.amount &&
    item.fromCurrency === conversion.fromCurrency &&
    item.toCurrency === conversion.toCurrency
  );

  if (!isDuplicate) {
    conversionHistory.unshift(conversion);
    if (conversionHistory.length > 10) conversionHistory.pop();
    localStorage.setItem('conversionHistory', JSON.stringify(conversionHistory));
    updateHistoryDisplay(conversionHistory);
  }
}

function loadConversionHistory() {
  const conversionHistory = JSON.parse(localStorage.getItem('conversionHistory')) || [];
  updateHistoryDisplay(conversionHistory);
}

function updateHistoryDisplay(conversionHistory) {
  historyList.innerHTML = '';
  if (!conversionHistory || conversionHistory.length === 0) {
    historyList.innerHTML = '<li class="history-item">No conversion history yet</li>';
    return;
  }

  conversionHistory.forEach((conversion, index) => {
    const historyItem = document.createElement('li');
    historyItem.className = 'history-item';
    historyItem.dataset.index = index;

    const fromCurrencyName = getCurrencyName(conversion.fromCurrency);
    const toCurrencyName = getCurrencyName(conversion.toCurrency);

    historyItem.innerHTML = `
      <div class="history-amount">${conversion.amount} ${conversion.fromCurrency} → ${conversion.result} ${conversion.toCurrency}</div>
      <div class="history-currencies">${fromCurrencyName} to ${toCurrencyName}</div>
      <div class="history-date">${conversion.timestamp}</div>
    `;
    historyList.appendChild(historyItem);
  });
}

function loadHistoryItem(event) {
  const historyItem = event.target.closest('.history-item');
  if (!historyItem || historyItem.textContent === 'No conversion history yet') return;

  const conversionHistory = JSON.parse(localStorage.getItem('conversionHistory')) || [];
  const index = parseInt(historyItem.dataset.index);
  const conversion = conversionHistory[index];
  if (conversion) {
    amountInput.value = conversion.amount;
    fromCurrencySelect.value = conversion.fromCurrency;
    toCurrencySelect.value = conversion.toCurrency;
    fromCurrencySearch.value = getCurrencyDisplayText(conversion.fromCurrency);
    toCurrencySearch.value = getCurrencyDisplayText(conversion.toCurrency);
    autoConvertCurrency();
  }
}

// ------------------ CHART ------------------
function toggleChart() {
  chartContainer.classList.toggle('active');
  if (chartContainer.classList.contains('active')) {
    toggleChartButton.innerHTML = '<i class="fas fa-chart-line"></i> Hide Chart';
    renderHistoryChart();
  } else {
    toggleChartButton.innerHTML = '<i class="fas fa-chart-line"></i> Show Chart';
  }
}

function renderHistoryChart() {
  const conversionHistory = JSON.parse(localStorage.getItem('conversionHistory')) || [];
  if (conversionHistory.length === 0) {
    chartContainer.innerHTML = '<p>No data available for chart</p>';
    return;
  }

  const labels = conversionHistory.map(conv => `${conv.fromCurrency} to ${conv.toCurrency}`).reverse();
  const rates = conversionHistory.map(conv => parseFloat(conv.rate)).reverse();

  if (chart) chart.destroy();

  const ctx = historyChart.getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Exchange Rate',
        data: rates,
        borderColor: '#9172e7',
        backgroundColor: 'rgba(145, 114, 231, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: 'Recent Exchange Rates'
        },
        legend: { display: false }
      },
      scales: {
        y: { beginAtZero: false }
      }
    }
  });
}

// ------------------ CLEAR ------------------
function clearHistory() {
  localStorage.removeItem('conversionHistory');
  updateHistoryDisplay([]);
  if (chartContainer.classList.contains('active')) {
    chartContainer.classList.remove('active');
    toggleChartButton.innerHTML = '<i class="fas fa-chart-line"></i> Show Chart';
  }
  if (chart) {
    chart.destroy();
    chart = null;
  }
}

// ------------------ START ------------------
document.addEventListener('DOMContentLoaded', initApp);