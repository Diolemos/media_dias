(function () {
  'use strict';

  // Constantes de conversão de tempo para segundos
  const SECONDS_PER_MINUTE = 60;
  const SECONDS_PER_HOUR = 60 * SECONDS_PER_MINUTE; // 3.600
  const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;   // 86.400

  /**
   * Expressão regular para extrair durações compostas por combinações opcionais
   * de dias (d), horas (h), minutos (m) e segundos (s).
   *
   * Detalhes da regex:
   * - (?<![A-Za-z0-9_]) e (?![A-Za-z0-9_]): evitam casamentos no meio de palavras
   *   ou códigos alfanuméricos.
   * - (?=\s*\d+\s*[dhms]): garante que ao menos um componente de tempo esteja presente.
   * - (?:(\d+)\s*d)? : captura dias em grupo 1
   * - (?:(\d+)\s*h)? : captura horas em grupo 2
   * - (?:(\d+)\s*m)? : captura minutos em grupo 3
   * - (?:(\d+)\s*s)? : captura segundos em grupo 4
   */
  const DURATION_REGEX =
    /(?<![A-Za-z0-9_])(?=\s*\d+\s*[dhms])(?:(\d+)\s*d)?\s*(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*(?:(\d+)\s*s)?(?![A-Za-z0-9_])/gi;

  const formEl = document.getElementById('duration-form');
  const textareaEl = document.getElementById('input-text');
  const resultAreaEl = document.getElementById('result-area');

  /**
   * Extrai todas as durações encontradas no texto e converte cada uma em segundos.
   * @param {string} text
   * @returns {{ entries: Array<{ raw: string, days: number, hours: number, minutes: number, seconds: number, totalSeconds: number }>, totalSeconds: number }}
   */
  function extractDurations(text) {
    const entries = [];
    let totalSeconds = 0;

    // Reinicia lastIndex por segurança em chamadas repetidas com flag /g
    DURATION_REGEX.lastIndex = 0;
    let match;

    while ((match = DURATION_REGEX.exec(text)) !== null) {
      const rawMatch = match[0].trim();
      const days = match[1] ? parseInt(match[1], 10) : 0;
      const hours = match[2] ? parseInt(match[2], 10) : 0;
      const minutes = match[3] ? parseInt(match[3], 10) : 0;
      const seconds = match[4] ? parseInt(match[4], 10) : 0;

      if (days === 0 && hours === 0 && minutes === 0 && seconds === 0 && !/\d/.test(rawMatch)) {
        continue;
      }

      const entrySeconds =
        days * SECONDS_PER_DAY +
        hours * SECONDS_PER_HOUR +
        minutes * SECONDS_PER_MINUTE +
        seconds;

      entries.push({
        raw: rawMatch,
        days,
        hours,
        minutes,
        seconds,
        totalSeconds: entrySeconds
      });

      totalSeconds += entrySeconds;
    }

    return { entries, totalSeconds };
  }

  /**
   * Decompõe um total de segundos em dias inteiros, horas, minutos e segundos.
   * @param {number} totalSeconds
   * @returns {{ days: number, hours: number, minutes: number, seconds: number }}
   */
  function decomposeSeconds(totalSeconds) {
    const safeSeconds = Math.max(0, Math.round(totalSeconds));
    const days = Math.floor(safeSeconds / SECONDS_PER_DAY);
    const remAfterDays = safeSeconds % SECONDS_PER_DAY;
    const hours = Math.floor(remAfterDays / SECONDS_PER_HOUR);
    const remAfterHours = remAfterDays % SECONDS_PER_HOUR;
    const minutes = Math.floor(remAfterHours / SECONDS_PER_MINUTE);
    const seconds = remAfterHours % SECONDS_PER_MINUTE;

    return { days, hours, minutes, seconds };
  }

  /**
   * Formata a decomposição em string legível: "Xd Yh Zm Ws".
   * @param {{ days: number, hours: number, minutes: number, seconds: number }} parts
   * @returns {string}
   */
  function formatDHMS(parts) {
    return `${parts.days}d ${parts.hours}h ${parts.minutes}m ${parts.seconds}s`;
  }

  /**
   * Escapa caracteres HTML para evitar injeção na renderização de mensagens.
   * @param {string} str
   * @returns {string}
   */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Renderiza mensagem de aviso ou erro na área de resultado.
   * @param {string} title
   * @param {string} description
   */
  function renderNotice(title, description) {
    if (!resultAreaEl) {
      return;
    }

    resultAreaEl.classList.remove('hidden');
    resultAreaEl.innerHTML = `
      <div class="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200">
        <p class="font-semibold">${escapeHtml(title)}</p>
        <p class="mt-1 text-sm text-amber-200/80">${escapeHtml(description)}</p>
      </div>
    `;
  }

  /**
   * Calcula e exibe a média em dias e os detalhes da soma.
   */
  function calculateAndRenderAverage() {
    try {
      if (!textareaEl || !resultAreaEl) {
        return;
      }

      const text = textareaEl.value || '';

      if (!text.trim()) {
        renderNotice(
          'Nenhum texto informado',
          'Cole ou digite algum conteúdo contendo durações (ex.: 77d 1h 30m 26s) e clique em "Gerar média".'
        );
        return;
      }

      const { entries, totalSeconds } = extractDurations(text);
      const count = entries.length;

      if (count === 0) {
        renderNotice(
          'Nenhuma duração encontrada',
          'Não foi possível identificar padrões de tempo com "d", "h", "m" ou "s" no texto fornecido.'
        );
        return;
      }

      const averageSeconds = totalSeconds / count;
      const averageDaysDecimal = averageSeconds / SECONDS_PER_DAY;
      const averageParts = decomposeSeconds(averageSeconds);
      const totalParts = decomposeSeconds(totalSeconds);

      const formattedDecimalDays = averageDaysDecimal.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

      const formattedTotalDaysDecimal = (totalSeconds / SECONDS_PER_DAY).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });

      resultAreaEl.classList.remove('hidden');
      resultAreaEl.innerHTML = `
        <div class="flex flex-col gap-5">
          <!-- Destaque principal: Média em dias -->
          <div class="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-5">
            <p class="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Média de dias por registro
            </p>
            <div class="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span class="font-mono text-3xl font-extrabold text-white sm:text-4xl">
                ${escapeHtml(formattedDecimalDays)} dias
              </span>
              <span class="font-mono text-base font-semibold text-emerald-300 sm:text-lg">
                (${escapeHtml(formatDHMS(averageParts))})
              </span>
            </div>
          </div>

          <!-- Resumo complementar -->
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div class="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
              <p class="text-xs font-medium text-slate-400">Registros encontrados</p>
              <p class="mt-1 font-mono text-lg font-bold text-slate-100">${count}</p>
            </div>

            <div class="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
              <p class="text-xs font-medium text-slate-400">Tempo total somado (d h m s)</p>
              <p class="mt-1 font-mono text-sm font-semibold text-slate-100 sm:text-base">
                ${escapeHtml(formatDHMS(totalParts))}
              </p>
            </div>

            <div class="rounded-lg border border-slate-800 bg-slate-900/90 p-3.5">
              <p class="text-xs font-medium text-slate-400">Tempo total em dias decimais</p>
              <p class="mt-1 font-mono text-lg font-bold text-slate-100">
                ${escapeHtml(formattedTotalDaysDecimal)} dias
              </p>
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      renderNotice(
        'Erro ao processar os dados',
        err && err.message ? err.message : 'Ocorreu um erro inesperado durante o cálculo.'
      );
    }
  }

  if (formEl) {
    formEl.addEventListener('submit', function (event) {
      event.preventDefault();
      calculateAndRenderAverage();
    });
  }

  window.addEventListener('DOMContentLoaded', calculateAndRenderAverage);
})();