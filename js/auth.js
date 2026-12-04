// ==========================================
// CONTROLE GLOBAL DE AUTENTICAÇÃO, PERMISSÕES E RESPONSIVIDADE
// Almoxarifado 3.0 - Santuário Nacional
// ==========================================

(function() {
  const path = window.location.pathname.split('/').pop().toLowerCase();
  const isLoginPage = path === 'login183.html' || path === 'login.html';

  const perfil = sessionStorage.getItem('usuario_perfil') || localStorage.getItem('usuario_perfil');
  const podeEditar = sessionStorage.getItem('usuario_pode_editar') || localStorage.getItem('usuario_pode_editar');

  if (!perfil && !isLoginPage) {
    window.location.href = 'login183.html';
    return;
  }

  if (perfil && isLoginPage) {
    window.location.href = 'index.html';
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('responsiveCssLink')) {
      const cssLink = document.createElement('link');
      cssLink.id = 'responsiveCssLink';
      cssLink.rel = 'stylesheet';
      cssLink.href = 'css/responsive.css';
      document.head.appendChild(cssLink);
    }

    if (!isLoginPage) {
      configurarMenuMobile();
    }

    const elNome = document.getElementById('responsavelNome');
    if (elNome) {
      const nomeSalvo = sessionStorage.getItem('usuario_nome') || (podeEditar === 'true' ? 'Administrador' : 'Visitante (Leitura)');
      elNome.textContent = nomeSalvo;
    }

    if (podeEditar === 'false') {
      aplicarModoLeitura();
    }
  });
})();

function configurarMenuMobile() {
  const sidebar = document.querySelector('aside.sidebar');
  if (!sidebar) return;

  if (!document.getElementById('mobileTopbar')) {
    const topbar = document.createElement('div');
    topbar.id = 'mobileTopbar';
    topbar.className = 'mobile-topbar';
    topbar.innerHTML = `
      <div class="mobile-brand">
        <i data-lucide="box" style="width: 20px; height: 20px;"></i>
        <span>Almoxarifado 3.0</span>
      </div>
      <button class="mobile-menu-btn" id="btnToggleMobileMenu">
        <i data-lucide="menu" style="width: 18px; height: 18px;"></i> Menu
      </button>
    `;
    document.body.insertBefore(topbar, document.body.firstChild);

    const overlay = document.createElement('div');
    overlay.id = 'sidebarOverlay';
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);

    const btnToggle = document.getElementById('btnToggleMobileMenu');
    btnToggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('active');
    });

    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });

    sidebar.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        sidebar.classList.remove('open');
        overlay.classList.remove('active');
      });
    });

    if (window.lucide) lucide.createIcons();
  }
}

function aplicarModoLeitura() {
  document.body.classList.add('modo-leitura');

  const mainContent = document.querySelector('.main-content');
  if (mainContent && !document.getElementById('bannerModoLeitura')) {
    const banner = document.createElement('div');
    banner.id = 'bannerModoLeitura';
    banner.style.cssText = `
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e40af;
      padding: 10px 16px;
      border-radius: 10px;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.84rem;
      font-weight: 600;
      box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    `;
    banner.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px;">
        <i data-lucide="eye" style="width: 18px; height: 18px; color: #2563eb;"></i>
        <span><b>Modo Somente Leitura (Visitante):</b> Você pode consultar todos os dados, arquivo 2026, gráficos e baixar PDFs/Excel. Edições e exclusões estão bloqueadas.</span>
      </div>
      <span style="background: #dbeafe; color: #1e40af; padding: 4px 10px; border-radius: 6px; font-size: 0.72rem; font-weight: 700; text-transform: uppercase;">Apenas Leitura</span>
    `;
    mainContent.insertBefore(banner, mainContent.firstChild);
    if (window.lucide) lucide.createIcons();
  }

  const style = document.createElement('style');
  style.id = 'styleModoLeitura';
  style.innerHTML = `
    body.modo-leitura .btn-submit,
    body.modo-leitura #btnNovoCadastro,
    body.modo-leitura .btn-excluir,
    body.modo-leitura .btn-danger,
    body.modo-leitura .btn-delete,
    body.modo-leitura .btn-action.edit,
    body.modo-leitura .btn-action.duplicate,
    body.modo-leitura .btn-action.delete,
    body.modo-leitura .btn-row-action,
    body.modo-leitura [onclick*="abrirModal"],
    body.modo-leitura [onclick*="openModal"],
    body.modo-leitura [onclick*="openNewProduct"],
    body.modo-leitura [onclick*="openRequest"],
    body.modo-leitura [onclick*="openExit"],
    body.modo-leitura [onclick*="excluir"],
    body.modo-leitura [onclick*="deletar"],
    body.modo-leitura [onclick*="editar"],
    body.modo-leitura [onclick*="migrarPara2027"],
    body.modo-leitura [onclick*="toggleStatus"] {
      display: none !important;
    }
    body.modo-leitura select.status-badge,
    body.modo-leitura input[type="checkbox"] {
      pointer-events: none !important;
      opacity: 0.85;
    }
  `;
  document.head.appendChild(style);

  document.addEventListener('submit', (e) => {
    if ((sessionStorage.getItem('usuario_pode_editar') || localStorage.getItem('usuario_pode_editar')) === 'false' && e.target.id !== 'formLoginAdmin') {
      e.preventDefault();
      alert('⚠️ Modo Somente Leitura: Apenas o Administrador pode salvar alterações.');
      return false;
    }
  }, true);
}

function fazerLogout() {
  sessionStorage.clear();
  localStorage.removeItem('usuario_perfil');
  localStorage.removeItem('usuario_nome');
  localStorage.removeItem('usuario_pode_editar');
  window.location.href = 'login183.html';
}

