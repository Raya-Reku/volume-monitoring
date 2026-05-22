const REFRESH_INTERVAL_SECONDS = 60;
const RING_CIRCUMFERENCE = 326.73;

const mockVolumeData = [
  { asset: "USDT", indodax: 159.36, reku: 49.26, tokocrypto: 48.9 },
  { asset: "BTC", indodax: 29.17, reku: 11.1, tokocrypto: 7.49 },
  { asset: "XRP", indodax: 16.91, reku: 6.74, tokocrypto: 2.01 },
  { asset: "ETH", indodax: 12.11, reku: 7.82, tokocrypto: 3.66 },
  { asset: "SOL", indodax: 9.88, reku: 4.47, tokocrypto: 2.35 },
  { asset: "DOGE", indodax: 6.39, reku: 2.59, tokocrypto: 2.42 },
  { asset: "MOVE", indodax: 0.07, reku: 2.7, tokocrypto: 0 },
  { asset: "ADA", indodax: 1.41, reku: 1.03, tokocrypto: 0.41 },
  { asset: "SUI", indodax: 8.66, reku: 0.99, tokocrypto: 5.38 },
  { asset: "PEPE", indodax: 4.35, reku: 1.04, tokocrypto: 0 },
];

let currentData = [...mockVolumeData];
let countdown = REFRESH_INTERVAL_SECONDS;

const elements = {
  tableBody: document.querySelector("#volume-table-body"),
  countdown: document.querySelector("#countdown"),
  ringProgress: document.querySelector(".ring-progress"),
  loadingState: document.querySelector("#loading-state"),
  tableCard: document.querySelector(".table-card"),
  refreshTimes: {
    indodax: document.querySelector("#last-refresh-indodax"),
    reku: document.querySelector("#last-refresh-reku"),
    tokocrypto: document.querySelector("#last-refresh-tokocrypto"),
  },
};

function calculateAction(indodax, reku, tokocrypto) {
  const x = indodax;
  const y = tokocrypto;
  const z = reku;
  const d = x - y;
  const absd = Math.abs(d);

  const betaPos = 0.7 + (1 - 0.7) * (1 / (1 + Math.exp(-0.015 * (d - 350))));
  const alphaPos = 0.007 * (1 - 1 / (1 + Math.exp(-0.015 * (d - 350))));

  const betaNeg = 0.007 * (1 - 1 / (1 + Math.exp(0.1 * (d + 150))));
  const alphaNeg = 0.7 + (0.9 - 0.7) * (1 / (1 + Math.exp(0.1 * (d + 150))));

  const upperPos = x - betaPos * absd;
  const lowerPos = y - alphaPos * absd;

  const upperNeg = y - alphaNeg * absd;
  const lowerNeg = x + betaNeg * absd;

  if (d > 10) {
    if (z > upperPos) return "Reduce";
    if (z < lowerPos) return "Increase";
    return "Maintain";
  }

  if (d <= -10) {
    if (z > upperNeg) return "Reduce";
    if (z < lowerNeg) return "Increase";
    return "Maintain";
  }

  if (z < Math.min(x, y) - 5) return "Increase";
  if (z > Math.max(x, y) + 5) return "Reduce";
  return "Maintain";
}

function formatVolume(value) {
  return `${value.toFixed(2)} b`;
}

function formatTime(date = new Date()) {
  return `${new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date)} WIB`;
}

function getActionClass(action) {
  return `action-${action.toLowerCase()}`;
}

function getSortedTopRekuData(data) {
  return [...data].sort((a, b) => b.reku - a.reku).slice(0, 10);
}

function renderTable(data) {
  const rows = getSortedTopRekuData(data)
    .map((item) => {
      const action = calculateAction(item.indodax, item.reku, item.tokocrypto);

      return `
        <tr>
          <td>
            <span class="asset-cell">
              <span class="asset-icon" aria-hidden="true">${item.asset.slice(0, 2)}</span>
              ${item.asset}
            </span>
          </td>
          <td>${formatVolume(item.indodax)}</td>
          <td>${formatVolume(item.reku)}</td>
          <td>${formatVolume(item.tokocrypto)}</td>
          <td>
            <span class="action-badge ${getActionClass(action)}">${action}</span>
          </td>
        </tr>
      `;
    })
    .join("");

  elements.tableBody.innerHTML = rows;
  elements.tableBody.classList.remove("fade-refresh");
  void elements.tableBody.offsetWidth;
  elements.tableBody.classList.add("fade-refresh");
}

function renderRefreshTimes() {
  const now = formatTime();
  elements.refreshTimes.indodax.textContent = now;
  elements.refreshTimes.reku.textContent = now;
  elements.refreshTimes.tokocrypto.textContent = now;
}

function setLoading(isLoading) {
  elements.loadingState.textContent = isLoading ? "Updating" : "Live";
  elements.loadingState.classList.toggle("is-loading", isLoading);
}

function updateCountdownVisual() {
  elements.countdown.textContent = countdown;
  const progressRatio = countdown / REFRESH_INTERVAL_SECONDS;
  elements.ringProgress.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);
}

function simulateVolumeChange(value) {
  const swing = 1 + (Math.random() - 0.5) * 0.09;
  return Math.max(0, Number((value * swing).toFixed(2)));
}

function getSimulatedData(data) {
  return data.map((item) => ({
    ...item,
    indodax: simulateVolumeChange(item.indodax),
    reku: simulateVolumeChange(item.reku),
    tokocrypto: simulateVolumeChange(item.tokocrypto),
  }));
}

function refreshDashboard() {
  setLoading(true);
  elements.tableCard.classList.add("is-pulsing");

  window.setTimeout(() => {
    currentData = getSimulatedData(currentData);
    renderTable(currentData);
    renderRefreshTimes();
    setLoading(false);
    elements.tableCard.classList.remove("is-pulsing");
  }, 650);
}

function startAutoRefresh() {
  window.setInterval(() => {
    countdown -= 1;

    if (countdown <= 0) {
      countdown = REFRESH_INTERVAL_SECONDS;
      refreshDashboard();
    }

    updateCountdownVisual();
  }, 1000);
}

function initDashboard() {
  renderTable(currentData);
  renderRefreshTimes();
  updateCountdownVisual();
  startAutoRefresh();
}

document.addEventListener("DOMContentLoaded", initDashboard);
