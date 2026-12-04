export const $ = (sel, root = document) => root.querySelector(sel);

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Minúsculas sem acento, para busca. */
export const normalize = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const MONTHS_PT = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MONTHS_ABBR = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
export const WEEKDAYS = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];
export const WEEKDAY_ABBR = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];

/** "2026-06-11" → { day: 11, month: 6, weekday: 'QUINTA', wd: 'QUI' } */
export function dateParts(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  const wdIdx = d.getUTCDay();
  return { day: d.getUTCDate(), month: d.getUTCMonth() + 1, weekday: WEEKDAYS[wdIdx], wd: WEEKDAY_ABBR[wdIdx] };
}

export const formatDateLong = (iso) => {
  const { day, month } = dateParts(iso);
  return `${day} de ${MONTHS_PT[month - 1]} de 2026`;
};

export const formatDateShort = (iso) => {
  const { day, month } = dateParts(iso);
  return `${day}/${MONTHS_ABBR[month - 1].charAt(0)}${MONTHS_ABBR[month - 1].slice(1).toLowerCase()}`;
};

export const capitalize = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : '');
