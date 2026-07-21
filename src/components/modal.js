// App Huerta - Modal Component

export function showModal({ title, content, footer, size = 'md', onClose }) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';

  const maxWidths = { sm: '400px', md: '560px', lg: '720px', xl: '900px' };

  backdrop.innerHTML = `
    <div class="modal" style="max-width: ${maxWidths[size] || maxWidths.md}">
      <div class="modal-header">
        <h3>${title}</h3>
        <button class="modal-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="modal-body">${typeof content === 'string' ? content : ''}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>
  `;

  // If content is a DOM element, append it
  if (content instanceof HTMLElement) {
    backdrop.querySelector('.modal-body').innerHTML = '';
    backdrop.querySelector('.modal-body').appendChild(content);
  }

  document.body.appendChild(backdrop);

  // Animate in
  requestAnimationFrame(() => backdrop.classList.add('active'));

  const close = () => {
    backdrop.classList.remove('active');
    setTimeout(() => {
      backdrop.remove();
      if (onClose) onClose();
    }, 250);
  };

  // Close on backdrop click
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  // Close on X button
  backdrop.querySelector('.modal-close').addEventListener('click', close);

  // Close on Escape
  const escHandler = (e) => {
    if (e.key === 'Escape') {
      close();
      document.removeEventListener('keydown', escHandler);
    }
  };
  document.addEventListener('keydown', escHandler);

  return { close, element: backdrop };
}

/** Confirm dialog */
export function showConfirm({ title, message, confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false }) {
  return new Promise((resolve) => {
    const content = `<p style="color: var(--text-secondary); line-height: 1.6;">${message}</p>`;
    const footer = `
      <button class="btn btn-secondary" data-action="cancel">${cancelText}</button>
      <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm">${confirmText}</button>
    `;

    const { close, element } = showModal({
      title,
      content,
      footer,
      size: 'sm',
      onClose: () => resolve(false)
    });

    element.querySelector('[data-action="cancel"]').addEventListener('click', () => {
      close();
      resolve(false);
    });

    element.querySelector('[data-action="confirm"]').addEventListener('click', () => {
      close();
      resolve(true);
    });
  });
}
