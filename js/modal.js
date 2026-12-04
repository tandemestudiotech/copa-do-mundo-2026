// Gerenciador único das folhas modais (.groups-menu). Uma pilha: abrir uma modal "por cima"
// esconde a anterior, e fechar volta para ela (ex.: Seleções → ficha da seleção → voltar).

const stack = []; // [{ el, returnFocus }]

function show(el) {
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  el.querySelector('.groups-menu__close')?.focus();
}
function hide(el) {
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

/** Abre a modal `id`. Com `stacked`, a modal atual fica guardada para voltar ao fechar. */
export function openModal(id, { stacked = false } = {}) {
  const el = document.getElementById(id);
  if (!el) return;
  const returnFocus = document.activeElement;
  if (stacked && stack.length) hide(stack[stack.length - 1].el);
  else closeAll({ restoreFocus: false });
  stack.push({ el, returnFocus });
  show(el);
  document.body.style.overflow = 'hidden';
}

export function closeModal() {
  const top = stack.pop();
  if (!top) return;
  hide(top.el);
  const prev = stack[stack.length - 1];
  if (prev) {
    show(prev.el);
    return;
  }
  document.body.style.overflow = '';
  top.returnFocus?.focus?.();
}

export function closeAll({ restoreFocus = true } = {}) {
  const first = stack[0];
  while (stack.length) hide(stack.pop().el);
  document.body.style.overflow = '';
  if (restoreFocus) first?.returnFocus?.focus?.();
}

export const isModalOpen = () => stack.length > 0;

/** Liga fechar (×, fundo, Esc) a todas as modais da página. */
export function initModals() {
  document.querySelectorAll('.groups-menu').forEach((el) => {
    el.querySelector('.groups-menu__backdrop')?.addEventListener('click', closeModal);
    el.querySelector('.groups-menu__close')?.addEventListener('click', closeModal);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isModalOpen()) {
      e.stopImmediatePropagation();
      closeModal();
    }
  });
}
