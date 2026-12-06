/* 夜神访客公告与来信交互；不接触游戏、存档或 localStorage */
(() => {
  'use strict';
  const dialog = document.getElementById('supportDialog');
  const openButton = document.querySelector('[data-support-open]');
  if (!dialog || !openButton) return;
  const closeButton = dialog.querySelector('[data-support-close]');
  const qrImage = document.getElementById('supportQrImage');
  const qrPlaceholder = document.getElementById('supportQrPlaceholder');
  let qrRequested = false;

  // 二维码必须等访客主动点击后才发起网络请求，避免首页加载时产生 404。
  const loadQrOnDemand = () => {
    if (!qrImage || !qrPlaceholder || qrRequested) return;
    qrRequested = true;
    qrImage.addEventListener('load', () => {
      qrImage.hidden = false;
      qrPlaceholder.hidden = true;
    }, { once: true });
    qrImage.addEventListener('error', () => {
      qrImage.hidden = true;
      qrPlaceholder.hidden = false;
    }, { once: true });
    qrImage.src = 'assets/mm_reward_qrcode_1796521312278.png';
  };

  openButton.addEventListener('click', () => {
    loadQrOnDemand();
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
