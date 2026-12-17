const SECONDS_PER_DAY = 86400;

// Captura números SEI no padrão PMJ (ex: 26.0.164293-3) e padrão federal (ex: 00000.000000/2026-00)
const SEI_REGEX = /\b(?:\d{2}\.\d\.\d{5,7}-\d|\d{5}\.\d{6}\/\d{4}-\d{2})\b/g;

// Captura durações no formato Xd Yh Zm Ws (com qualquer combinação presente)
const DURATION_REGEX =
  /(?<![A-Za-z0-9_])(?=\d+\s*[dhms])(?:(\d+)\s*d)?(?:\s*(\d+)\s*h)?(?:\s*(\d+)\s*m)?(?:\s*(\d+)\s*s)?(?![A-Za-z0-9_])/gi;

const inputText = document.getElementById("inputText");
const calcBtn = document.getElementById("calcBtn");
const errorMsg = document.getElementById("errorMsg");
const reportSection = document.getElementById("reportSection");
const reportCountBadge = document.getElementById("reportCountBadge");
const processTableBody = document.getElementById("processTableBody");
const totalProcessesCell = document.getElementById("totalProcessesCell");
const totalSecondsCell = document.getElementById("totalSecondsCell");
const totalDaysCell = document.getElementById("totalDaysCell");
const averageDaysValue = document.getElementById("averageDaysValue");
const averageFormattedValue = document.getElementById("averageFormattedValue");

function formatSecondsToDHMS(totalSeconds) {
  const rounded = Math.round(totalSeconds);
  const days = Math.floor(rounded / SECONDS_PER_DAY);
  const hours = Math.floor((rounded % SECONDS_PER_DAY) / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function parseProcesses(text) {
  const seiMatches = [...text.matchAll(SEI_REGEX)].map((match) => ({
    value: match[0],
    index: match.index,
  }));

  const durationMatches = [...text.matchAll(DURATION_REGEX)];
  const records = [];
  let lastDurationEnd = 0;

  for (const match of durationMatches) {
    const durationIndex = match.index;
    const rawTime = match[0].trim();

    const days = parseInt(match[1] || "0", 10);
    const hours = parseInt(match[2] || "0", 10);
    const minutes = parseInt(match[3] || "0", 10);
    const seconds = parseInt(match[4] || "0", 10);

    const totalSeconds =
      days * SECONDS_PER_DAY + hours * 3600 + minutes * 60 + seconds;

    // Encontra o número SEI mais próximo que antecede este tempo (após o tempo anterior)
    let matchedSei = null;
    for (let i = seiMatches.length - 1; i >= 0; i--) {
      const sei = seiMatches[i];
      if (sei.index < durationIndex && sei.index >= lastDurationEnd) {
        matchedSei = sei.value;
        break;
      }
    }

    records.push({
      sei: matchedSei || "Não identificado",
      rawTime,
      totalSeconds,
    });

    lastDurationEnd = durationIndex + match[0].length;
  }

  return records;
}

function renderReport(records) {
  processTableBody.innerHTML = "";

  let totalSeconds = 0;

  records.forEach((item, idx) => {
    totalSeconds += item.totalSeconds;

    const tr = document.createElement("tr");

    const tdIndex = document.createElement("td");
    tdIndex.textContent = String(idx + 1);

    const tdSei = document.createElement("td");
    tdSei.textContent = item.sei;

    const tdTime = document.createElement("td");
    tdTime.textContent = item.rawTime;

    tr.append(tdIndex, tdSei, tdTime);
    processTableBody.appendChild(tr);
  });

  const count = records.length;
  const totalDays = totalSeconds / SECONDS_PER_DAY;
  const averageSeconds = totalSeconds / count;
  const averageDays = totalDays / count;

  reportCountBadge.textContent = `${count} ${count === 1 ? "processo" : "processos"}`;
  totalProcessesCell.textContent = count.toLocaleString("pt-BR");
  totalSecondsCell.textContent = `${totalSeconds.toLocaleString("pt-BR")} s`;
  totalDaysCell.textContent = `${totalDays.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} dias`;

  averageDaysValue.textContent = `${averageDays.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} dias`;

  averageFormattedValue.textContent = `(${formatSecondsToDHMS(averageSeconds)})`;

  errorMsg.classList.add("hidden");
  reportSection.classList.remove("hidden");
}

calcBtn.addEventListener("click", () => {
  const text = inputText.value.trim();

  if (!text) {
    reportSection.classList.add("hidden");
    errorMsg.textContent =
      "Cole os dados dos processos antes de gerar o relatório.";
    errorMsg.classList.remove("hidden");
    return;
  }

  const records = parseProcesses(text);

  if (records.length === 0) {
    reportSection.classList.add("hidden");
    errorMsg.textContent =
      "Nenhum tempo válido (ex: 77d 1h 30m 26s) foi encontrado no texto colado.";
    errorMsg.classList.remove("hidden");
    return;
  }

  renderReport(records);
});
