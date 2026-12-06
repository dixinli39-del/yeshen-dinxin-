/* 夜神访客公告与来信交互；不接触游戏、存档或 localStorage */
(() => {
  'use strict';

  const get = (id) => document.getElementById(id);
  const noticeDialog = get('noticeModal');
  const letterDialog = get('letterModal');
  const supportDialog = get('supportDialog');

  const openDialog = (dialog, trigger) => {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    const closeButton = dialog.querySelector('[data-visitor-close], [data-support-close]');
    if (closeButton) closeButton.focus();
    dialog.dataset.returnFocus = trigger?.getAttribute('data-focus-key') || '';
  };

  const closeDialog = (dialog) => {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  };

  document.querySelectorAll('[data-notice-open]').forEach((button) => {
    button.addEventListener('click', () => openDialog(noticeDialog, button));
  });
  document.querySelectorAll('[data-letter-open]').forEach((button) => {
    button.addEventListener('click', () => openDialog(letterDialog, button));
  });

  document.querySelectorAll('[data-visitor-close]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(button.closest('dialog')));
  });

  [noticeDialog, letterDialog].forEach((dialog) => {
    if (!dialog) return;
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  // 二维码仅在访客点击「自愿支持」后请求，不在首页初始化时加载。
  const supportOpen = document.querySelector('[data-support-open]');
  const supportClose = supportDialog?.querySelector('[data-support-close]');
  const qrImage = get('supportQrImage');
  const qrPlaceholder = get('supportQrPlaceholder');
  let qrRequested = false;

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

  if (supportOpen) {
    supportOpen.addEventListener('click', () => {
      loadQrOnDemand();
      openDialog(supportDialog, supportOpen);
    });
  }
  if (supportClose) supportClose.addEventListener('click', () => closeDialog(supportDialog));
  if (supportDialog) {
    supportDialog.addEventListener('click', (event) => {
      if (event.target === supportDialog) closeDialog(supportDialog);
    });
  }

  // 原生 dialog 支持 Esc；关闭后将焦点还给相应触发按钮。
  [[noticeDialog, '[data-notice-open]'], [letterDialog, '[data-letter-open]'], [supportDialog, '[data-support-open]']]
    .forEach(([dialog, selector]) => {
      if (!dialog) return;
      dialog.addEventListener('close', () => {
        const trigger = document.querySelector(selector);
        if (trigger) trigger.focus();
      });
      dialog.addEventListener('cancel', () => {
        const trigger = document.querySelector(selector);
        if (trigger) trigger.focus();
      });
    });
})();
