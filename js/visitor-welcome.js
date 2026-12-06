/* 夜神访客公告与来信交互；不接触游戏、存档或 localStorage */
(() => {
  'use strict';
  const dialog = document.getElementById('supportDialog');
  const openButton = document.querySelector('[data-support-open]');
  if (!dialog || !openButton) return;
  const closeButton = dialog.querySelector('[data-support-close]');
  const qrImage = document.getElementById('supportQrImage');
  const qrPlaceholder = document.getElementById('supportQrPlaceholder');

  if (qrImage && qrPlaceholder) {\n    qrImage.src = 'assets/support-qr.png';
    qrImage.addEventListener('load', () => {
      qrImage.hidden = false;
      qrPlaceholder.hidden = true;
    });
    qrImage.addEventListener('error', () => {
      qrImage.hidden = true;
      qrPlaceholder.hidden = false;
    });
    if (qrImage.complete && qrImage.naturalWidth > 0) {
      qrImage.hidden = false;
      qrPlaceholder.hidden = true;
    }
  }

  openButton.addEventListener('click', () => {
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    if (closeButton) closeButton.focus();
  });

  const close = () => {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    openButton.focus();
  };
  if (closeButton) closeButton.addEventListener('click', close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  dialog.addEventListener('cancel', () => openButton.focus());
})();
