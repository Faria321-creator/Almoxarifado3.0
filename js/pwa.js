// ==========================================================================
// ALMOXARIFADO 3.0 — GERENCIADOR DE INSTALAÇÃO PWA (CELULAR E COMPUTADOR)
// ==========================================================================

(function () {
  let deferredPrompt = null;

  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    const ua = window.navigator.userAgent || '';
    const iOSDevice = /iphone|ipad|ipod/i.test(ua);
    const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return iOSDevice || iPadOS;
  }

  function isSecureContextForSW() {
    return (
      location.protocol === 'https:' ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1'
    );
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !isSecureContextForSW()) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js', { scope: './' })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const newWorker = reg.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                if (window.V3 && typeof window.V3.toast === 'function') {
                  window.V3.toast('Nova versão do app disponível. Recarregue para atualizar.', 'info');
                }
              }
            });
          });
        })
        .catch((err) => {
          console.warn('Falha ao registrar Service Worker:', err);
        });
    });
  }

  function syncInstallButtons() {
    const installed = isStandalone();
    const btns = document.querySelectorAll('[data-pwa-install-btn]');
    btns.forEach((btn) => {
      if (installed) {
        btn.style.display = 'none';
      } else {
        btn.style.display = 'flex';
        const label = btn.querySelector('[data-pwa-install-label]');
        if (label) {
          label.textContent = deferredPrompt
            ? 'Instalar App Agora'
            : isIOS()
            ? 'Instalar no iPhone/iPad'
            : 'Instalar App (PC / Celular)';
        }
      }
    });
  }

  function ensureModalStyles() {
    if (document.getElementById('pwaInstallModalStyle')) return;
    const style = document.createElement('style');
    style.id = 'pwaInstallModalStyle';
    style.textContent = `
      .pwa-modal-backdrop {
        position: fixed; inset: 0; z-index: 10050;
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(4px);
        display: flex; align-items: center; justify-content: center;
        padding: 16px;
      }
      .pwa-modal-card {
        width: 100%; max-width: 430px;
        background: #0f172a; color: #f8fafc;
        border: 1px solid #334155; border-radius: 16px;
        padding: 22px; box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
        font-family: 'Inter', sans-serif;
      }
      .pwa-modal-header {
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; margin-bottom: 14px;
      }
      .pwa-modal-title {
        display: flex; align-items: center; gap: 10px;
        font-size: 1.02rem; font-weight: 800; color: #10b981;
      }
      .pwa-modal-close {
        background: rgba(255,255,255,0.08); border: none; color: #cbd5e1;
        width: 30px; height: 30px; border-radius: 8px; cursor: pointer;
        font-size: 1rem; font-weight: 700;
      }
      .pwa-modal-body {
        font-size: 0.86rem; color: #cbd5e1; line-height: 1.55;
        display: flex; flex-direction: column; gap: 10px;
      }
      .pwa-modal-step {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px; padding: 10px 12px;
      }
      .pwa-modal-step b { color: #ffffff; }
      .pwa-modal-ok {
        margin-top: 14px; width: 100%; padding: 10px;
        background: linear-gradient(135deg, #10b981, #059669);
        color: #ffffff; border: none; border-radius: 10px;
        font-size: 0.88rem; font-weight: 700; cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  function showHelpModal(title, stepsHtml) {
    ensureModalStyles();
    const existing = document.getElementById('pwaInstallHelpModal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'pwaInstallHelpModal';
    modal.className = 'pwa-modal-backdrop';
    modal.innerHTML = `
      <div class="pwa-modal-card" onclick="event.stopPropagation()">
        <div class="pwa-modal-header">
          <div class="pwa-modal-title">
            <span>📲</span>
            <span>${title}</span>
          </div>
          <button type="button" class="pwa-modal-close" aria-label="Fechar">✕</button>
        </div>
        <div class="pwa-modal-body">${stepsHtml}</div>
        <button type="button" class="pwa-modal-ok">Entendi</button>
      </div>
    `;
    const close = () => modal.remove();
    modal.addEventListener('click', close);
    modal.querySelector('.pwa-modal-close').addEventListener('click', close);
    modal.querySelector('.pwa-modal-ok').addEventListener('click', close);
    document.body.appendChild(modal);
  }

  async function installApp() {
    if (isStandalone()) {
      if (window.V3 && typeof window.V3.toast === 'function') {
        window.V3.toast('O Almoxarifado 3.0 já está instalado!', 'info');
      }
      return;
    }

    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      deferredPrompt = null;
      syncInstallButtons();
      if (choice && choice.outcome === 'accepted') {
        if (window.V3 && typeof window.V3.toast === 'function') {
          window.V3.toast('Instalando Almoxarifado 3.0...', 'success');
        }
      }
      return;
    }

    if (location.protocol === 'file:') {
      showHelpModal(
        'Publicar para Instalar no Celular e PC',
        `
          <div class="pwa-modal-step">
            Você abriu os arquivos direto do disco (<code>file://</code>). Para baixar e instalar como aplicativo no <b>celular</b> e no <b>computador</b>, o sistema precisa ser acessado por um link <b>HTTPS</b> (ou servidor local).
          </div>
          <div class="pwa-modal-step">
            <b>Jeito mais rápido (grátis):</b> envie a pasta do projeto no <b>Netlify Drop</b> (app.netlify.com/drop) ou no <b>GitHub Pages</b>. Depois, basta abrir o link gerado no Chrome/Edge (PC ou Android) ou Safari (iPhone) e clicar em <b>Instalar App</b>.
          </div>
        `
      );
      return;
    }

    if (isIOS()) {
      showHelpModal(
        'Instalar no iPhone / iPad',
        `
          <div class="pwa-modal-step">
            <b>1.</b> Abra este site no navegador <b>Safari</b>.
          </div>
          <div class="pwa-modal-step">
            <b>2.</b> Toque no botão <b>Compartilhar</b> (ícone com seta para cima na barra inferior/superior).
          </div>
          <div class="pwa-modal-step">
            <b>3.</b> Role a lista e toque em <b>Adicionar à Tela de Início</b> → <b>Adicionar</b>.
          </div>
        `
      );
      return;
    }

    showHelpModal(
      'Instalar no Computador ou Android',
      `
        <div class="pwa-modal-step">
          <b>No Computador (Chrome ou Edge):</b> clique no ícone de instalação <b>(⊕ / monitor com seta)</b> no canto direito da barra de endereços, ou abra o menu <b>⋮</b> → <b>Salvar e compartilhar / Aplicativos</b> → <b>Instalar Almoxarifado 3.0</b>.
        </div>
        <div class="pwa-modal-step">
          <b>No Android (Chrome):</b> toque no menu <b>⋮</b> no canto superior direito → <b>Instalar aplicativo</b> (ou <b>Adicionar à tela inicial</b>).
        </div>
      `
    );
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    syncInstallButtons();
    if (window.V3 && typeof window.V3.toast === 'function') {
      window.V3.toast('Almoxarifado 3.0 instalado com sucesso!', 'success');
    }
  });

  window.PWA = {
    install: installApp,
    syncInstallButtons,
    isStandalone
  };

  registerServiceWorker();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncInstallButtons);
  } else {
    syncInstallButtons();
  }
})();
