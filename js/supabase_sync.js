// ==========================================================================
// SINCRONIZAÇÃO EM TEMPO REAL VIA SUPABASE STORAGE (PC E CELULAR)
// Almoxarifado 3.0 - Santuário Nacional de Aparecida
// ==========================================================================

const SYNC_SUPABASE_URL = 'https://tocmqlsicxuxfkiptgaj.supabase.co';
const SYNC_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvY21xbHNpY3h1eGZraXB0Z2FqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNTIyODEsImV4cCI6MjA5OTYyODI4MX0.B-UKh4qMQG02guuJhIlI-ZB0d4OjlByFyfOoGISiqMY';
const SYNC_STORAGE_PATH = 'fotos/almoxarifado_v3_cloud.json';

// Módulos integrados ao sistema 3.0 (2027 ativo + Arquivo 2026)
const SYNC_MODULE_KEYS = [
  'db_agenda',
  'db_historico_operacao_2027',
  'db_historico_operacao_2026',
  'db_historico_notebooks',
  'db_tvs_circulacao',
  'db_tvs_estoque',
  'db_tvs_novas',
  'manutencao_db',
  'db_material_estudo',
  'almoxarifado_insumos_v1'
];

const EXCEL_FILE_MAP = {
  'db_historico_operacao_2027': 'historico_operacao_2027.xlsx',
  'db_historico_notebooks': 'historico_notebooks.xlsx',
  'db_tvs_circulacao': 'tvs_em_circulação.xlsx',
  'db_tvs_estoque': 'tvs_em_estoque.xlsx',
  'db_tvs_novas': 'tvs_novas.xlsx'
};

const OPERACAO_DEFAULT_HEADER = [
  ['OPERADORES', 'Material', 'Data de saída', 'Aprovação', 'Local', 'Data de entrega', 'Status de Entrega', 'Observação', 'Nº Ordem de Serviço']
];

window.SupabaseSync = {
  isSaving: false,
  isPulling: false,
  isInitialized: false,
  originalSetItem: null,
  originalRemoveItem: null,
  debounceTimer: null,
  lastSyncTime: null,
  hasLocalChanges: false,

  async init() {
    if (this.isInitialized) return;
    this.isInitialized = true;

    this.originalSetItem = localStorage.setItem.bind(localStorage);
    this.originalRemoveItem = localStorage.removeItem.bind(localStorage);

    const self = this;
    localStorage.setItem = function(key, value) {
      self.originalSetItem(key, value);
      if (SYNC_MODULE_KEYS.includes(key) && !self.isPulling) {
        self.hasLocalChanges = true;
        self.schedulePush();
      }
    };

    localStorage.removeItem = function(key) {
      self.originalRemoveItem(key);
      if (SYNC_MODULE_KEYS.includes(key) && !self.isPulling) {
        self.hasLocalChanges = true;
        self.schedulePush();
      }
    };

    this.injectSyncBadge();

    await this.pullFromCloud();
    await this.ensureInitialData();

    window.addEventListener('beforeunload', () => {
      if (this.hasLocalChanges) {
        this.pushToCloud(true);
      }
    });

    setInterval(() => {
      if (!document.hidden && !this.isSaving) {
        this.pullFromCloud();
      }
    }, 45000);
  },

  schedulePush() {
    this.updateBadgeStatus('saving');
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.pushToCloud();
    }, 600);
  },

  async pullFromCloud() {
    if (this.isSaving) return;
    if (this.hasLocalChanges) return;

    this.isPulling = true;
    this.updateBadgeStatus('syncing');

    try {
      const url = `${SYNC_SUPABASE_URL}/storage/v1/object/public/${SYNC_STORAGE_PATH}?t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });

      if (res.ok) {
        const cloudData = await res.json();
        if (cloudData && typeof cloudData === 'object') {
          let mudouAlgum = false;

          for (const key of SYNC_MODULE_KEYS) {
            const cloudVal = cloudData[key];
            const localValRaw = localStorage.getItem(key);

            // Para db_historico_operacao_2027, um array com apenas 1 linha (cabeçalho) É válido e representa lista zerada!
            const isOp27 = key === 'db_historico_operacao_2027';
            const hasCloudContent = cloudVal !== undefined && cloudVal !== null &&
              (Array.isArray(cloudVal) ? (isOp27 ? cloudVal.length >= 1 : cloudVal.length > 0) : Object.keys(cloudVal || {}).length > 0);

            if (hasCloudContent) {
              const cloudValStr = JSON.stringify(cloudVal);
              if (localValRaw !== cloudValStr) {
                this.originalSetItem(key, cloudValStr);
                mudouAlgum = true;
              }
            } else if (localValRaw && localValRaw !== 'null' && localValRaw !== '{}' && localValRaw !== '[]') {
              this.hasLocalChanges = true;
            }
          }

          this.lastSyncTime = new Date();
          this.updateBadgeStatus('synced');

          if (this.hasLocalChanges) {
            this.schedulePush();
          }

          if (mudouAlgum) {
            this.refreshPageTables();
          }
        }
      } else {
        this.updateBadgeStatus('synced');
      }
    } catch (e) {
      console.warn('SupabaseSync pull warning:', e);
      this.updateBadgeStatus('offline');
    } finally {
      this.isPulling = false;
    }
  },

  async pushToCloud() {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.isSaving) return;
    this.isSaving = true;
    this.updateBadgeStatus('saving');

    try {
      const payload = {
        _updated_at: new Date().toISOString(),
        _version: '3.0',
        _source: navigator.userAgent
      };

      SYNC_MODULE_KEYS.forEach(key => {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            payload[key] = JSON.parse(raw);
          } catch (e) {
            payload[key] = raw;
          }
        }
      });

      const res = await fetch(`${SYNC_SUPABASE_URL}/storage/v1/object/${SYNC_STORAGE_PATH}`, {
        method: 'POST',
        headers: {
          'apikey': SYNC_SUPABASE_KEY,
          'Authorization': `Bearer ${SYNC_SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          'x-upsert': 'true'
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        this.hasLocalChanges = false;
        this.lastSyncTime = new Date();
        this.updateBadgeStatus('synced');
      } else {
        throw new Error(`Status ${res.status}: ${res.statusText}`);
      }
    } catch (e) {
      console.warn('SupabaseSync push error:', e);
      this.updateBadgeStatus('error');
    } finally {
      this.isSaving = false;
    }
  },

  async ensureInitialData() {
    let precisaSubir = false;

    // Garante cabeçalho zerado de Operação 2027 se ainda não existir
    const op27 = localStorage.getItem('db_historico_operacao_2027');
    if (!op27) {
      this.originalSetItem('db_historico_operacao_2027', JSON.stringify(OPERACAO_DEFAULT_HEADER));
      precisaSubir = true;
    }

    // Fallback offline para o Arquivo 2026 via JSON local
    const op26 = localStorage.getItem('db_historico_operacao_2026');
    if (!op26 || op26 === '[]') {
      try {
        const res26 = await fetch('Arquivo_2026/saidas_operacao_2026.json');
        if (res26.ok) {
          const rows26 = await res26.json();
          if (Array.isArray(rows26) && rows26.length > 1) {
            this.originalSetItem('db_historico_operacao_2026', JSON.stringify(rows26));
          }
        }
      } catch (e) {}
    }

    // Demais planilhas Excel
    for (const [key, filename] of Object.entries(EXCEL_FILE_MAP)) {
      if (key === 'db_historico_operacao_2027') continue;
      const localVal = localStorage.getItem(key);
      let arr = [];
      try { if (localVal) arr = JSON.parse(localVal); } catch (e) {}

      if (!Array.isArray(arr) || arr.length < 2) {
        try {
          const res = await fetch(filename);
          if (res.ok && window.XLSX) {
            const buf = await res.arrayBuffer();
            const wb = XLSX.read(buf, { type: 'array' });
            const jsonRows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
            if (jsonRows && jsonRows.length > 1) {
              this.originalSetItem(key, JSON.stringify(jsonRows));
              precisaSubir = true;
            }
          }
        } catch (err) {}
      }
    }

    if (precisaSubir) {
      await this.pushToCloud();
      this.refreshPageTables();
    }
  },

  refreshPageTables() {
    try {
      if (typeof window.carregarExcel === 'function') window.carregarExcel();
      if (typeof window.carregarTodosDados === 'function') window.carregarTodosDados();
      if (typeof window.carregarDados === 'function') window.carregarDados();
      if (typeof window.renderPastas === 'function') window.renderPastas();
      if (typeof window.renderFolders === 'function') window.renderFolders();
      if (typeof window.renderizarTabela === 'function' && window.dadosPlanilha) window.renderizarTabela(window.dadosPlanilha);
      if (typeof window.carregarInsumos === 'function') window.carregarInsumos();
      if (window.lucide) window.lucide.createIcons();
    } catch (e) {
      console.warn('Erro ao atualizar interface:', e);
    }
  },

  injectSyncBadge() {
    if (document.getElementById('supabaseSyncWidget')) return;

    const widget = document.createElement('div');
    widget.id = 'supabaseSyncWidget';
    widget.style.cssText = `
      position: fixed;
      bottom: 16px;
      right: 16px;
      z-index: 9999;
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid #334155;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 0.76rem;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
      transition: all 0.2s ease;
    `;
    widget.title = 'Clique para sincronizar com a Nuvem 3.0 agora';
    widget.innerHTML = `
      <span id="syncDot" style="width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block;"></span>
      <span id="syncText">Nuvem 3.0 Conectada</span>
      <span id="syncBtnAction" style="color: #94a3b8; font-size: 0.7rem; border-left: 1px solid #475569; padding-left: 6px;">🔄 Sincronizar</span>
    `;

    widget.addEventListener('click', async () => {
      widget.style.transform = 'scale(0.95)';
      setTimeout(() => widget.style.transform = 'scale(1)', 150);
      await this.pullFromCloud();
      await this.pushToCloud();
    });

    if (document.body) {
      document.body.appendChild(widget);
    } else {
      document.addEventListener('DOMContentLoaded', () => document.body.appendChild(widget));
    }
  },

  updateBadgeStatus(status) {
    const dot = document.getElementById('syncDot');
    const text = document.getElementById('syncText');
    if (!dot || !text) return;

    if (status === 'saving') {
      dot.style.background = '#f59e0b';
      text.textContent = 'Salvando na Nuvem...';
    } else if (status === 'syncing') {
      dot.style.background = '#3b82f6';
      text.textContent = 'Sincronizando...';
    } else if (status === 'synced') {
      dot.style.background = '#10b981';
      const timeStr = this.lastSyncTime ? this.lastSyncTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'OK';
      text.textContent = `Nuvem 3.0 (${timeStr})`;
    } else if (status === 'offline') {
      dot.style.background = '#94a3b8';
      text.textContent = 'Modo Local (Offline)';
    } else if (status === 'error') {
      dot.style.background = '#ef4444';
      text.textContent = 'Erro de Conexão';
    }
  }
};

window.SupabaseSync.init();

