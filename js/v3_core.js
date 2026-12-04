// ==========================================================================
// ALMOXARIFADO 3.0 — NÚCLEO COMPARTILHADO (UI, TEMA, BUSCA GLOBAL, PDF VETORIAL, EXCEL)
// Santuário Nacional de Aparecida
// ==========================================================================

(function () {
  // Aplica o tema salvo imediatamente antes de pintar a tela
  const savedTheme = localStorage.getItem('almox_v3_theme') || 'light';
  if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();

window.V3 = {
  NAV_ITEMS: [
    { type: 'link', href: 'index.html', icon: 'layout-dashboard', label: 'Dashboard Geral', pages: ['index.html', ''] },
    { type: 'section', title: 'Módulos de Áudio & Vídeo' },
    { type: 'link', href: 'index183.html', icon: 'layers', label: 'Inventário A&V (183)', pages: ['index183.html'] },
    { type: 'link', href: 'analytics.html', icon: 'bar-chart-3', label: 'Sysman Analytics', pages: ['analytics.html'] },
    { type: 'section', title: 'Controles Operacionais' },
    { type: 'link', href: 'historico operacao.html', icon: 'send', label: 'Lançamentos Operação 2027', pages: ['historico operacao.html'] },
    { type: 'link', href: 'historico notebooks.html', icon: 'monitor', label: 'Lançamentos Notebooks', pages: ['historico notebooks.html'] },
    { type: 'link', href: 'agenda.html', icon: 'calendar', label: 'Agenda de Eventos', pages: ['agenda.html'] },
    { type: 'link', href: 'manutencao.html', icon: 'wrench', label: 'Manutenção Externa', pages: ['manutencao.html'] },
    { type: 'link', href: 'material de estudo.html', icon: 'clipboard-list', label: 'Listas de Estudos', pages: ['material de estudo.html'] },
    { type: 'link', href: 'TVs em circulacao.html', icon: 'tv', label: 'Controle de TVs', pages: ['tvs em circulacao.html', 'tvs em estoque.html', 'tvs instaladas.html', 'tvs novas.html'] },
    { type: 'link', href: 'insumos.html', icon: 'package-search', label: 'Controle de Insumos', pages: ['insumos.html'] }
  ],

  init() {
    this.ensureThemeCss();
    this.renderUnifiedSidebar();
    this.setupKeyboardShortcuts();
    this.ensureToastContainer();
    if (window.lucide) window.lucide.createIcons();
  },

  ensureThemeCss() {
    if (!document.getElementById('v3ThemeCss')) {
      const link = document.createElement('link');
      link.id = 'v3ThemeCss';
      link.rel = 'stylesheet';
      link.href = 'css/v3_theme.css';
      document.head.appendChild(link);
    }
  },

  renderUnifiedSidebar() {
    const sidebar = document.querySelector('aside.sidebar');
    if (!sidebar) return;

    const currentFile = decodeURIComponent(window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const userName = sessionStorage.getItem('usuario_nome') || localStorage.getItem('usuario_nome') || 'Administrador';

    let menuHtml = '';
    this.NAV_ITEMS.forEach(item => {
      if (item.type === 'section') {
        menuHtml += `<div class="sidebar-section-title">${item.title}</div>`;
      } else {
        const isActive = item.pages.includes(currentFile);
        menuHtml += `<li><a href="${item.href}" class="${isActive ? 'active' : ''}"><i data-lucide="${item.icon}"></i><span>${item.label}</span></a></li>`;
      }
    });

    sidebar.innerHTML = `
      <div class="sidebar-brand">
        <div class="sidebar-brand-left">
          <i data-lucide="box"></i>
          <span>Almoxarifado</span>
        </div>
        <span class="v3-badge">v3.0</span>
      </div>

      <button type="button" class="v3-quick-search-btn" onclick="V3.openQuickSearch()">
        <span style="display:flex;align-items:center;gap:7px;"><i data-lucide="search" style="width:14px;height:14px;"></i> Busca Global...</span>
        <span class="v3-kbd">Ctrl+K</span>
      </button>

      <ul class="sidebar-menu">${menuHtml}</ul>

      <div class="sidebar-footer">
        <button type="button" class="v3-install-btn" id="btnInstallPwa" data-pwa-install-btn onclick="window.PWA && window.PWA.install()">
          <i data-lucide="download" style="width:14px;height:14px;"></i>
          <span data-pwa-install-label>Instalar App (PC / Celular)</span>
        </button>
        <button type="button" class="v3-theme-btn" id="btnToggleTheme" onclick="V3.toggleTheme()">
          <i data-lucide="${isDark ? 'sun' : 'moon'}" style="width:14px;height:14px;"></i>
          <span>${isDark ? 'Modo Claro' : 'Modo Escuro'}</span>
        </button>
        <div class="sidebar-footer-row">
          <span id="responsavelNome" style="font-size:0.75rem;color:#94a3b8;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${userName}</span>
          <button id="btnSair" onclick="fazerLogout()" title="Sair do Sistema" style="background:none;border:none;color:#f87171;cursor:pointer;display:flex;align-items:center;gap:4px;font-size:0.75rem;font-weight:700;flex-shrink:0;">
            <i data-lucide="log-out" style="width:14px;height:14px;"></i> Sair
          </button>
        </div>
      </div>
    `;
    if (window.PWA && typeof window.PWA.syncInstallButtons === 'function') {
      window.PWA.syncInstallButtons();
    }
  },

  toggleTheme() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    if (next === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    localStorage.setItem('almox_v3_theme', next);
    const btn = document.getElementById('btnToggleTheme');
    if (btn) {
      btn.innerHTML = `<i data-lucide="${next === 'dark' ? 'sun' : 'moon'}" style="width:14px;height:14px;"></i><span>${next === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>`;
      if (window.lucide) lucide.createIcons();
    }
  },

  ensureToastContainer() {
    if (!document.getElementById('v3-toast-container')) {
      const c = document.createElement('div');
      c.id = 'v3-toast-container';
      document.body.appendChild(c);
    }
  },

  toast(msg, type = 'success') {
    this.ensureToastContainer();
    const container = document.getElementById('v3-toast-container');
    const el = document.createElement('div');
    el.className = `v3-toast ${type}`;
    const iconName = type === 'error' ? 'x-circle' : type === 'warning' ? 'alert-triangle' : type === 'info' ? 'info' : 'check-circle-2';
    el.innerHTML = `<i data-lucide="${iconName}" style="width:18px;height:18px;flex-shrink:0;"></i><span>${msg}</span>`;
    container.appendChild(el);
    if (window.lucide) lucide.createIcons();
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  },

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        this.openQuickSearch();
      } else if (e.key === 'Escape') {
        const cmd = document.getElementById('v3CmdOverlay');
        if (cmd && cmd.classList.contains('active')) {
          cmd.classList.remove('active');
        }
      }
    });
  },

  openQuickSearch() {
    let overlay = document.getElementById('v3CmdOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'v3CmdOverlay';
      overlay.className = 'v3-cmd-overlay';
      overlay.innerHTML = `
        <div class="v3-cmd-box" onclick="event.stopPropagation()">
          <div class="v3-cmd-input-wrap">
            <i data-lucide="search" style="width:18px;height:18px;color:#10b981;"></i>
            <input type="text" id="v3CmdInput" placeholder="Buscar módulo, operador, equipamento, notebook, TV, insumo ou arquivo 2026..." oninput="V3.renderQuickSearch(this.value)">
            <button onclick="document.getElementById('v3CmdOverlay').classList.remove('active')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-weight:700;font-size:0.78rem;">ESC</button>
          </div>
          <div class="v3-cmd-results" id="v3CmdResults"></div>
        </div>
      `;
      overlay.addEventListener('click', () => overlay.classList.remove('active'));
      document.body.appendChild(overlay);
    }

    overlay.classList.add('active');
    const inp = document.getElementById('v3CmdInput');
    inp.value = '';
    this.renderQuickSearch('');
    setTimeout(() => inp.focus(), 50);
    if (window.lucide) lucide.createIcons();
  },

  renderQuickSearch(query) {
    const container = document.getElementById('v3CmdResults');
    if (!container) return;
    const q = (query || '').toLowerCase().trim();
    const results = [];

    // 1. Módulos
    this.NAV_ITEMS.filter(x => x.type === 'link').forEach(m => {
      if (!q || m.label.toLowerCase().includes(q)) {
        results.push({ title: m.label, sub: `Abrir módulo (${m.href})`, tag: 'Módulo', href: m.href });
      }
    });

    if (q.length >= 2) {
      // 2. Operação 2027
      try {
        const op27 = JSON.parse(localStorage.getItem('db_historico_operacao_2027') || '[]');
        op27.slice(1).forEach(r => {
          const txt = r.join(' ').toLowerCase();
          if (txt.includes(q)) {
            results.push({ title: `${r[1] || 'Material'} — ${r[0] || ''}`, sub: `Local: ${r[4] || '-'} • Status: ${r[6] || 'Pendente'}`, tag: 'Operação 2027', href: 'historico operacao.html' });
          }
        });
      } catch (e) {}

      // 3. Arquivo 2026
      try {
        const op26 = JSON.parse(localStorage.getItem('db_historico_operacao_2026') || '[]');
        let count26 = 0;
        for (let i = 1; i < op26.length && count26 < 8; i++) {
          const r = op26[i];
          if (r && r.join(' ').toLowerCase().includes(q)) {
            count26++;
            results.push({ title: `[2026] ${r[1] || 'Material'} — ${r[0] || ''}`, sub: `Local: ${r[4] || '-'} • Status: ${r[6] || '-'}`, tag: 'Arquivo 2026', href: 'historico operacao.html?pasta=2026' });
          }
        }
      } catch (e) {}

      // 4. Notebooks
      try {
        const nbs = JSON.parse(localStorage.getItem('db_historico_notebooks') || '[]');
        nbs.slice(1).forEach(r => {
          if (r && r.join(' ').toLowerCase().includes(q)) {
            results.push({ title: `${r[1] || 'Notebook'} (${r[2] || '-'})`, sub: `Colaborador: ${r[0] || '-'} • ${r[6] || 'Pendente'}`, tag: 'Notebooks', href: 'historico notebooks.html' });
          }
        });
      } catch (e) {}

      // 5. Agenda
      try {
        const ag = JSON.parse(localStorage.getItem('db_agenda') || '[]');
        ag.forEach(a => {
          if (`${a.nome} ${a.cat} ${a.status}`.toLowerCase().includes(q)) {
            results.push({ title: a.nome, sub: `Data: ${a.data} • ${a.status}`, tag: 'Agenda', href: 'agenda.html' });
          }
        });
      } catch (e) {}

      // 6. Manutenção
      try {
        const man = JSON.parse(localStorage.getItem('manutencao_db') || '[]');
        man.forEach(m => {
          if (`${m.equip} ${m.desc} ${m.assist} ${m.serie}`.toLowerCase().includes(q)) {
            results.push({ title: `${m.equip} (${m.assist})`, sub: `Série: ${m.serie || '-'} • ${m.entregue ? 'Entregue' : 'Em Assistência'}`, tag: 'Manutenção', href: 'manutencao.html' });
          }
        });
      } catch (e) {}

      // 7. Insumos
      try {
        const ins = JSON.parse(localStorage.getItem('almoxarifado_insumos_v1') || '{}');
        (ins.products || []).forEach(p => {
          if (`${p.name} ${p.code}`.toLowerCase().includes(q)) {
            results.push({ title: p.name, sub: `Cód: ${p.code || '-'} • Estoque: ${p.stock} (Mín: ${p.min})`, tag: 'Insumos', href: 'insumos.html' });
          }
        });
      } catch (e) {}
    }

    const limited = results.slice(0, 20);
    if (limited.length === 0) {
      container.innerHTML = `<div style="padding:24px;text-align:center;color:var(--text-muted);font-size:0.85rem;">Nenhum resultado encontrado para "<b>${query}</b>".</div>`;
      return;
    }

    container.innerHTML = limited.map(item => `
      <a class="v3-cmd-item" href="${item.href}">
        <div class="v3-cmd-item-left">
          <div class="v3-cmd-item-title">${item.title}</div>
          <div class="v3-cmd-item-sub">${item.sub}</div>
        </div>
        <span class="v3-cmd-tag">${item.tag}</span>
      </a>
    `).join('');
  },

  // ========================================================================
  // EXPORTADOR UNIVERSAL DE PDF VETORIAL (ALTA DEFINIÇÃO — jsPDF + AutoTable)
  // ========================================================================
  exportarPDF({
    title = 'Relatório do Sistema',
    subtitle = 'Almoxarifado 3.0 - Santuário Nacional de Aparecida',
    metaRight = '',
    filename = 'Relatorio_Almoxarifado_3.0.pdf',
    columns = [],
    rows = [],
    orientation = 'landscape',
    columnStyles = {},
    statusColKey = null
  }) {
    const jspdfObj = window.jspdf || {};
    const jsPDFClass = jspdfObj.jsPDF || window.jsPDF;

    if (!jsPDFClass) {
      this.toast('Biblioteca jsPDF não carregada. Recarregue a página.', 'error');
      return false;
    }

    const doc = new jsPDFClass({ orientation, unit: 'mm', format: 'a4' });
    const pageW = orientation === 'landscape' ? 297 : 210;
    const pageH = orientation === 'landscape' ? 210 : 297;
    const marginX = 8;
    const usableW = pageW - marginX * 2;
    const dataAtual = new Date().toLocaleDateString('pt-BR');
    const horaAtual = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    doc.autoTable({
      columns,
      body: rows,
      startY: 23,
      margin: { left: marginX, right: marginX, top: 23, bottom: 12 },
      tableWidth: usableW,
      styles: {
        font: 'helvetica',
        fontSize: 7.4,
        cellPadding: 1.6,
        valign: 'middle',
        overflow: 'linebreak',
        textColor: [30, 41, 59],
        lineColor: [226, 232, 240],
        lineWidth: 0.1
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 7.8,
        fontStyle: 'bold',
        halign: 'left',
        cellPadding: 2,
        lineColor: [51, 65, 85],
        lineWidth: 0.2
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      columnStyles,
      didParseCell: function (data) {
        if (statusColKey && data.section === 'body' && data.column.dataKey === statusColKey) {
          const st = String(data.cell.raw || '').toLowerCase();
          if (st.includes('devolv') || st.includes('conclu') || st.includes('ok') || st.includes('almoxarifado') || st.includes('dispon')) {
            data.cell.styles.textColor = [21, 128, 61];
            data.cell.styles.fillColor = [220, 252, 231];
            data.cell.styles.fontStyle = 'bold';
          } else if (st.includes('atras') || st.includes('ñ ok') || st.includes('baixado') || st.includes('urgente')) {
            data.cell.styles.textColor = [153, 27, 27];
            data.cell.styles.fillColor = [254, 226, 226];
            data.cell.styles.fontStyle = 'bold';
          } else if (st.includes('operação') || st.includes('operacao') || st.includes('instalad')) {
            data.cell.styles.textColor = [30, 64, 175];
            data.cell.styles.fillColor = [219, 234, 254];
            data.cell.styles.fontStyle = 'bold';
          } else if (st.includes('pendente') || st.includes('andamento') || st.includes('manuten') || st.includes('transferido')) {
            data.cell.styles.textColor = [146, 64, 14];
            data.cell.styles.fillColor = [254, 243, 199];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      },
      didDrawPage: function () {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(`Almoxarifado 3.0  |  ${title}`, marginX, 10);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.8);
        doc.setTextColor(100, 116, 139);
        doc.text(subtitle, marginX, 15);

        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text(`Gerado em: ${dataAtual} às ${horaAtual}  |  Total: ${rows.length} registro(s)`, pageW - marginX, 10, { align: 'right' });
        if (metaRight) {
          doc.setTextColor(100, 116, 139);
          doc.text(metaRight, pageW - marginX, 15, { align: 'right' });
        }

        doc.setDrawColor(16, 185, 129);
        doc.setLineWidth(0.6);
        doc.line(marginX, 18, pageW - marginX, 18);

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.3);
        doc.line(marginX, pageH - 8, pageW - marginX, pageH - 8);

        doc.setFontSize(7.2);
        doc.setTextColor(148, 163, 184);
        doc.text('Almoxarifado 3.0 • Santuário Nacional de Aparecida', marginX, pageH - 4);
      }
    });

    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(148, 163, 184);
      doc.text(`Página ${i} de ${totalPages}`, pageW - marginX, pageH - 4, { align: 'right' });
    }

    doc.save(filename);
    this.toast(`PDF gerado: ${filename}`, 'success');
    return true;
  },

  // ========================================================================
  // EXPORTADOR UNIVERSAL DE EXCEL (.xlsx)
  // ========================================================================
  exportarExcel(filename, sheetName, aoaRows) {
    if (typeof XLSX === 'undefined') {
      this.toast('Biblioteca SheetJS (XLSX) não carregada.', 'error');
      return false;
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoaRows);
    XLSX.utils.book_append_sheet(wb, ws, (sheetName || 'Dados').substring(0, 31));
    XLSX.writeFile(wb, filename);
    this.toast(`Planilha exportada: ${filename}`, 'success');
    return true;
  },

  // ========================================================================
  // BACKUP COMPLETO DO SISTEMA EM JSON
  // ========================================================================
  exportarBackupJSON() {
    const keys = [
      'db_agenda', 'db_historico_operacao_2027', 'db_historico_operacao_2026',
      'db_historico_notebooks', 'db_tvs_circulacao', 'db_tvs_estoque',
      'db_tvs_novas', 'manutencao_db', 'db_material_estudo', 'almoxarifado_insumos_v1'
    ];
    const snapshot = { _exported_at: new Date().toISOString(), _version: '3.0' };
    keys.forEach(k => {
      try {
        const raw = localStorage.getItem(k);
        if (raw) snapshot[k] = JSON.parse(raw);
      } catch (e) {}
    });
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `Backup_Almoxarifado_3.0_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    this.toast('Backup completo baixado em JSON!', 'success');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  window.V3.init();
});

