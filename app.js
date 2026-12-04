// ==========================================
// CONFIGURAÇÃO DO SUPABASE (ALMOXARIFADO 3.0)
// ==========================================
const SUPABASE_URL = 'https://tocmqlsicxuxfkiptgaj.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRvY21xbHNpY3h1eGZraXB0Z2FqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQwNTIyODEsImV4cCI6MjA5OTYyODI4MX0.B-UKh4qMQG02guuJhIlI-ZB0d4OjlByFyfOoGISiqMY';
const supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

const CODIGOS_ALMOXARIFADO = ['183', '01.03.21.007', '0103.21.007', '10321007', '010321007', '01.03.21.7'];

function isLocalAlmoxarifado(codigoLocal) {
  if (!codigoLocal) return false;
  const cod = String(codigoLocal).trim();
  const codNorm = cod.replace(/[.\s]/g, '').replace(/^0+/, '');
  return CODIGOS_ALMOXARIFADO.some(c => {
    const cNorm = c.replace(/[.\s]/g, '').replace(/^0+/, '');
    return cod === c || codNorm === cNorm;
  });
}

let inventario = [];
let itensFiltradosAtuais = [];
let filtroCategoriaAtivo = 'Todos';
let fotoFileCadastro = null;
let fotoFileEdicao = null;

async function uploadFotoParaSupabase(file) {
  if (!file || !supabaseClient) return null;

  const converterParaJpeg = (arquivo) => {
    return new Promise((resolve) => {
      if (typeof Compressor === 'undefined') { resolve(arquivo); return; }
      new Compressor(arquivo, {
        quality: 0.8,
        mimeType: 'image/jpeg',
        maxWidth: 1200,
        maxHeight: 1200,
        success(resultado) { resolve(resultado); },
        error() { resolve(arquivo); }
      });
    });
  };

  try {
    const fotoPronta = await converterParaJpeg(file);
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const { error } = await supabaseClient.storage.from('fotos').upload(fileName, fotoPronta, {
      contentType: 'image/jpeg', cacheControl: '3600', upsert: false
    });
    if (error) throw error;
    const { data: publicUrlData } = supabaseClient.storage.from('fotos').getPublicUrl(fileName);
    return publicUrlData.publicUrl;
  } catch (err) {
    console.error('Falha ao subir imagem:', err);
    if (window.V3) V3.toast('Aviso: Não foi possível enviar a foto.', 'warning');
    return null;
  }
}

async function carregarDadosDoBanco() {
  const statusBox = document.getElementById('statusInfo');
  if (statusBox) {
    statusBox.className = 'info-badge';
    statusBox.innerHTML = `<i data-lucide="loader" class="spin" style="width:14px;height:14px;"></i> Conectando...`;
    if (window.lucide) lucide.createIcons();
  }

  try {
    if (!supabaseClient) throw new Error('Supabase não carregado');
    const { data, error } = await supabaseClient.from('inventario').select('*').order('id', { ascending: false });
    if (error) throw error;
    inventario = data || [];

    if (statusBox) {
      statusBox.className = 'info-badge success';
      statusBox.innerHTML = `<i data-lucide="cloud" style="width:14px;height:14px;"></i> Nuvem: ${inventario.length} itens`;
      if (window.lucide) lucide.createIcons();
    }
    renderizarTabela();
  } catch (error) {
    console.error('Erro Supabase:', error.message);
    if (statusBox) {
      statusBox.className = 'info-badge error';
      statusBox.innerHTML = `<i data-lucide="alert-circle" style="width:14px;height:14px;"></i> Offline / Erro Supabase`;
      if (window.lucide) lucide.createIcons();
    }
    renderizarTabela();
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const fotoInput = document.getElementById('fotoInput');
  const editFotoInput = document.getElementById('edit-fotoInput');

  if (fotoInput) {
    fotoInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (file) {
        fotoFileCadastro = file;
        document.getElementById('previewCadastro').innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Preview">`;
      }
    });
  }

  if (editFotoInput) {
    editFotoInput.addEventListener('change', function(e) {
      const file = e.target.files[0];
      if (file) {
        fotoFileEdicao = file;
        document.getElementById('edit-preview').innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Preview">`;
      }
    });
  }

  carregarDadosDoBanco();
  if (window.lucide) lucide.createIcons();
});

function filtrarPorCategoria(categoria) {
  filtroCategoriaAtivo = categoria;
  document.querySelectorAll('#listaCategorias .category-pill').forEach(p => {
    p.classList.remove('active');
    if (p.textContent.includes(categoria) || (categoria === 'Todos' && p.textContent.includes('Todos'))) {
      p.classList.add('active');
    }
  });
  renderizarTabela();
}

function executarBusca() {
  renderizarTabela();
}

const MAPA_PATRIMONIO_PREFIXO = {
  'Microfone': 'MIC', 'Consoles': 'CON', 'Processadores': 'PRC', 'Amplificadores': 'AMP',
  'Line Array': 'LIN', 'Caixa Acustica': 'CXA', 'Subwoofer': 'SUB', 'Notebooks/Tablet': 'NTB',
  'Acessorios Multimidia': 'ACM', 'Pedestais': 'PED', 'Telas de Projeção': 'TLP', 'Televisores': 'TLV',
  'Receptor de Áudio RF': 'RAR', 'Transmissores de Áudio RF': 'TAR', 'Antenas': 'ANT',
  'Distribuidor de Sinal antena RF': 'DSA', 'Conversor de Sinal de RF/Luz': 'CSR', 'Projetores': 'PRJ',
  'Iluminação Cênica': 'ILC', 'Rede de Dados': 'RDD', 'Distribuidores de Energia': 'DSE',
  'Intrumentos Musicais': 'IMS', 'Equipamentos de Video CFTV': 'EDV', 'Conversores de Energia': 'CNE',
  'Conversor AD/DA Áudio': 'CNA', 'Distribuidores de Áudio': 'DAU', 'Distribuidores de Midia': 'RPM',
  'Racks de Transporte': 'RKT', 'Fones de Ouvido': 'FON', 'Outros': 'OUT',
  'Aplicadores': 'AMP', 'Processadores de áudio': 'PRC', 'Caixas de Som': 'CXA',
  'SubGrave': 'SUB', 'Notebooks': 'NTB', 'TVs': 'TLV', 'Antenas RF': 'ANT',
  'Fones EAR / Monitor': 'FON', 'HeardSet': 'HDS', 'HeadSet': 'HDS'
};

function autoPreencherPatrimonio() {
  const cat = document.getElementById('categoria')?.value;
  const campo = document.getElementById('patrimonio');
  if (cat && campo && MAPA_PATRIMONIO_PREFIXO[cat]) campo.value = MAPA_PATRIMONIO_PREFIXO[cat];
}

function autoPreencherPatrimonioEdicao() {
  const cat = document.getElementById('edit-categoria')?.value;
  const campo = document.getElementById('edit-patrimonio');
  if (cat && campo && MAPA_PATRIMONIO_PREFIXO[cat]) campo.value = MAPA_PATRIMONIO_PREFIXO[cat];
}

function extrairPatrimonioENumero(item) {
  const rawCodigo = (item.codigo || '').trim();
  const prefixoPadrao = MAPA_PATRIMONIO_PREFIXO[item.categoria] || '';
  if (!rawCodigo) return { patrimonio: prefixoPadrao || '-', numPatrimonio: '-' };

  if (rawCodigo.includes(' - ')) {
    const partes = rawCodigo.split(' - ');
    return { patrimonio: partes[0].trim() || prefixoPadrao || '-', numPatrimonio: partes.slice(1).join(' - ').trim() || '-' };
  }
  const matchHifen = rawCodigo.match(/^([A-Za-z]+)\s*-\s*([A-Za-z0-9\.\_\/]+)$/);
  if (matchHifen) return { patrimonio: matchHifen[1].toUpperCase(), numPatrimonio: matchHifen[2] };

  const matchEspaco = rawCodigo.match(/^([A-Za-z]{2,5})\s+([0-9\.\_\/\-]+)$/);
  if (matchEspaco) return { patrimonio: matchEspaco[1].toUpperCase(), numPatrimonio: matchEspaco[2] };

  if (/^[A-Za-z]{2,5}$/.test(rawCodigo)) return { patrimonio: rawCodigo.toUpperCase(), numPatrimonio: '-' };
  if (/^[0-9]/.test(rawCodigo)) return { patrimonio: prefixoPadrao || '-', numPatrimonio: rawCodigo };
  return { patrimonio: rawCodigo, numPatrimonio: '-' };
}

function renderizarTabela() {
  const corpoTabela = document.getElementById('corpoTabela');
  const avisoVazio = document.getElementById('avisoVazio');
  const contador = document.getElementById('contadorItens');
  const buscaTexto = (document.getElementById('buscaRapida')?.value || '').toLowerCase().trim();
  if (!corpoTabela) return;

  const itensAlmox = inventario.filter(item => isLocalAlmoxarifado(item.local));

  // KPIs do Almoxarifado 183
  const elReg = document.getElementById('kpiInvRegistros');
  const elUnid = document.getElementById('kpiInvUnidades');
  const elCls = document.getElementById('kpiInvClasses');
  const elFot = document.getElementById('kpiInvFotos');
  if (elReg) elReg.textContent = itensAlmox.length;
  if (elUnid) elUnid.textContent = itensAlmox.reduce((acc, i) => acc + (parseInt(i.quantidade) || 1), 0);
  if (elCls) elCls.textContent = new Set(itensAlmox.map(i => i.categoria).filter(Boolean)).size;
  if (elFot) elFot.textContent = itensAlmox.filter(i => Boolean(i.foto)).length;

  itensFiltradosAtuais = itensAlmox.filter(item => {
    const atendeCategoria = (filtroCategoriaAtivo === 'Todos' || item.categoria === filtroCategoriaAtivo);
    const patInfo = extrairPatrimonioENumero(item);
    const atendeBusca = !buscaTexto ||
      (item.codigo || '').toLowerCase().includes(buscaTexto) ||
      (patInfo.patrimonio || '').toLowerCase().includes(buscaTexto) ||
      (patInfo.numPatrimonio || '').toLowerCase().includes(buscaTexto) ||
      (item.marca || '').toLowerCase().includes(buscaTexto) ||
      (item.modelo || '').toLowerCase().includes(buscaTexto) ||
      (item.sn || '').toLowerCase().includes(buscaTexto) ||
      (item.local || '').toLowerCase().includes(buscaTexto) ||
      (item.observacoes || '').toLowerCase().includes(buscaTexto) ||
      (item.categoria || '').toLowerCase().includes(buscaTexto);
    return atendeCategoria && atendeBusca;
  });

  if (contador) contador.textContent = `${itensFiltradosAtuais.length} listados de ${itensAlmox.length} em estoque no 183`;

  corpoTabela.innerHTML = '';
  if (itensFiltradosAtuais.length === 0) {
    if (avisoVazio) avisoVazio.style.display = 'block';
    if (window.lucide) lucide.createIcons();
    return;
  }
  if (avisoVazio) avisoVazio.style.display = 'none';

  itensFiltradosAtuais.forEach(item => {
    const patInfo = extrairPatrimonioENumero(item);
    const tdFoto = item.foto
      ? `<td style="text-align:center;"><img src="${item.foto}" class="miniatura-tabela" onclick="abrirFotoGrande('${item.foto}')" alt="Foto"></td>`
      : `<td style="text-align:center;"><span class="sem-foto-icon"><i data-lucide="camera-off" style="width:16px;height:16px;"></i></span></td>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      ${tdFoto}
      <td><span class="badge-cat">${item.categoria || 'Outros'}</span></td>
      <td><strong>${patInfo.patrimonio}</strong></td>
      <td><strong style="color:#0284c7;">${patInfo.numPatrimonio}</strong></td>
      <td>${item.marca || '-'}</td>
      <td>${item.modelo || '-'}</td>
      <td><code style="font-size:0.78rem;background:#f1f5f9;padding:2px 5px;border-radius:4px;">${item.sn || 'S/N'}</code></td>
      <td><b>${item.quantidade ?? 1}</b></td>
      <td><span class="badge-loc">📍 ${item.local || '183'}</span></td>
      <td style="color:var(--text-muted);font-size:0.8rem;">${item.observacoes || '-'}</td>
      <td>
        <div class="action-buttons">
          <button class="btn-action edit" onclick="abrirModalEdicao('${item.id}')" title="Editar / Transferir"><i data-lucide="edit-3" style="width:14px;height:14px;"></i></button>
          <button class="btn-action duplicate" onclick="duplicarItem('${item.id}')" title="Duplicar"><i data-lucide="copy" style="width:14px;height:14px;"></i></button>
          <button class="btn-action delete" onclick="removerItemDoInventario('${item.id}')" title="Excluir"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
        </div>
      </td>
    `;
    corpoTabela.appendChild(tr);
  });
  if (window.lucide) lucide.createIcons();
}

function abrirModalCadastro() {
  const modal = document.getElementById('modalCadastro');
  if (modal) {
    modal.classList.add('active');
    if (window.lucide) lucide.createIcons();
    autoPreencherPatrimonio();
  }
}

function fecharModalCadastro() {
  document.getElementById('modalCadastro')?.classList.remove('active');
}

async function cadastrarNovoItem() {
  const categoria = document.getElementById('categoria').value;
  const prefixoPat = document.getElementById('patrimonio')?.value.trim() || '';
  const numeroPat = (document.getElementById('num_patrimonio') || document.getElementById('codigo'))?.value.trim() || '';
  let codigo = prefixoPat && numeroPat
    ? (numeroPat.toUpperCase().startsWith(prefixoPat.toUpperCase()) ? numeroPat : `${prefixoPat} - ${numeroPat}`)
    : (numeroPat || prefixoPat || 'S/N');

  const novoItem = {
    categoria,
    codigo,
    marca: document.getElementById('marca').value.trim(),
    modelo: document.getElementById('modelo').value.trim(),
    sn: document.getElementById('sn').value.trim() || 'S/N',
    quantidade: parseInt(document.getElementById('quantidade').value) || 1,
    local: document.getElementById('local').value.trim(),
    observacoes: document.getElementById('observacoes').value.trim(),
    foto: fotoFileCadastro ? await uploadFotoParaSupabase(fotoFileCadastro) : null
  };

  try {
    if (!supabaseClient) throw new Error('Supabase não disponível');
    const { error } = await supabaseClient.from('inventario').insert([novoItem]);
    if (error) throw error;

    try {
      const statusEquip = isLocalAlmoxarifado(novoItem.local) ? 'Em Almoxarifado' : 'Em Operação';
      if (novoItem.sn && novoItem.sn !== 'S/N' && novoItem.sn !== 'SN') {
        const { data: existente } = await supabaseClient.from('equipamentos').select('num_serie').eq('num_serie', novoItem.sn).maybeSingle();
        if (existente) {
          await supabaseClient.from('equipamentos').update({
            patrimonio: novoItem.codigo, classe: novoItem.categoria, fabricante: novoItem.marca,
            modelo: novoItem.modelo, codigo_local: novoItem.local, status: statusEquip
          }).eq('num_serie', novoItem.sn);
        } else {
          await supabaseClient.from('equipamentos').insert([{
            patrimonio: novoItem.codigo, classe: novoItem.categoria, fabricante: novoItem.marca,
            modelo: novoItem.modelo, num_serie: novoItem.sn, codigo_local: novoItem.local, status: statusEquip
          }]);
        }
      } else {
        await supabaseClient.from('equipamentos').insert([{
          patrimonio: novoItem.codigo, classe: novoItem.categoria, fabricante: novoItem.marca,
          modelo: novoItem.modelo, num_serie: novoItem.sn || 'S/N', codigo_local: novoItem.local, status: statusEquip
        }]);
      }
    } catch (e) {}

    document.getElementById('formCadastro').reset();
    document.getElementById('local').value = '01.03.21.007';
    document.getElementById('quantidade').value = '1';
    document.getElementById('previewCadastro').innerHTML = '';
    fotoFileCadastro = null;
    fecharModalCadastro();

    if (window.V3) V3.toast('Item cadastrado com sucesso no Supabase!', 'success');
    await carregarDadosDoBanco();
  } catch (error) {
    alert('Erro ao salvar no banco de dados: ' + (error.message || error));
  }
}

function abrirModalEdicao(idItem) {
  const item = inventario.find(i => String(i.id) === String(idItem));
  if (!item) return;

  const patInfo = extrairPatrimonioENumero(item);
  document.getElementById('edit-id').value = item.id;
  document.getElementById('edit-categoria').value = item.categoria || 'Outros';
  document.getElementById('edit-patrimonio').value = (patInfo.patrimonio && patInfo.patrimonio !== '-') ? patInfo.patrimonio : (MAPA_PATRIMONIO_PREFIXO[item.categoria] || '');
  document.getElementById('edit-num-patrimonio').value = (patInfo.numPatrimonio && patInfo.numPatrimonio !== '-') ? patInfo.numPatrimonio : '';
  document.getElementById('edit-marca').value = item.marca || '';
  document.getElementById('edit-modelo').value = item.modelo || '';
  document.getElementById('edit-sn').value = item.sn || '';
  document.getElementById('edit-quantidade').value = item.quantidade ?? 1;
  document.getElementById('edit-local').value = item.local || '';
  document.getElementById('edit-observacoes').value = item.observacoes || '';
  if (document.getElementById('edit-fotoInput')) document.getElementById('edit-fotoInput').value = '';
  fotoFileEdicao = null;
  document.getElementById('edit-preview').innerHTML = item.foto
    ? `<img src="${item.foto}" alt="Preview">`
    : `<span class="sem-foto-icon"><i data-lucide="camera-off"></i> Sem foto</span>`;

  document.getElementById('modalEditar').classList.add('active');
  if (window.lucide) lucide.createIcons();
}

function fecharModal() {
  document.getElementById('modalEditar')?.classList.remove('active');
}

async function salvarEdicaoItem() {
  const idItem = document.getElementById('edit-id').value;
  const itemAtual = inventario.find(i => String(i.id) === String(idItem));
  const novoLocal = document.getElementById('edit-local').value.trim();
  const eraAlmox = isLocalAlmoxarifado(itemAtual ? itemAtual.local : '');
  const ficaAlmox = isLocalAlmoxarifado(novoLocal);

  if (eraAlmox && !ficaAlmox) {
    if (!confirm(`⚠️ TRANSFERÊNCIA DE EQUIPAMENTO\n\nAo alterar o local para "${novoLocal}", este item sairá do Inventário do Almoxarifado (183) e ficará visível no Sysman Analytics.\n\nDeseja continuar?`)) return;
  }

  let urlFoto = itemAtual ? itemAtual.foto : null;
  if (fotoFileEdicao) urlFoto = await uploadFotoParaSupabase(fotoFileEdicao);

  const prefixoPat = document.getElementById('edit-patrimonio')?.value.trim() || '';
  const numeroPat = document.getElementById('edit-num-patrimonio')?.value.trim() || '';
  let codigo = prefixoPat && numeroPat
    ? (numeroPat.toUpperCase().startsWith(prefixoPat.toUpperCase()) ? numeroPat : `${prefixoPat} - ${numeroPat}`)
    : (numeroPat || prefixoPat || 'S/N');

  const dadosAtualizados = {
    categoria: document.getElementById('edit-categoria').value,
    codigo,
    marca: document.getElementById('edit-marca').value.trim(),
    modelo: document.getElementById('edit-modelo').value.trim(),
    sn: document.getElementById('edit-sn').value.trim() || 'S/N',
    quantidade: parseInt(document.getElementById('edit-quantidade').value) || 0,
    local: novoLocal,
    observacoes: document.getElementById('edit-observacoes').value.trim(),
    foto: urlFoto
  };

  try {
    const { error } = await supabaseClient.from('inventario').update(dadosAtualizados).eq('id', idItem);
    if (error) throw error;

    try {
      const statusEquip = isLocalAlmoxarifado(dadosAtualizados.local) ? 'Em Almoxarifado' : 'Em Operação';
      const codLocalEq = isLocalAlmoxarifado(dadosAtualizados.local) ? '10321007' : dadosAtualizados.local;
      if (dadosAtualizados.sn && dadosAtualizados.sn !== 'S/N' && dadosAtualizados.sn !== 'SN') {
        const { data: existente } = await supabaseClient.from('equipamentos').select('id').eq('num_serie', dadosAtualizados.sn).maybeSingle();
        if (existente) {
          await supabaseClient.from('equipamentos').update({
            patrimonio: dadosAtualizados.codigo, classe: dadosAtualizados.categoria, fabricante: dadosAtualizados.marca,
            modelo: dadosAtualizados.modelo, codigo_local: codLocalEq, status: statusEquip
          }).eq('num_serie', dadosAtualizados.sn);
        } else {
          await supabaseClient.from('equipamentos').insert([{
            patrimonio: dadosAtualizados.codigo, classe: dadosAtualizados.categoria, fabricante: dadosAtualizados.marca,
            modelo: dadosAtualizados.modelo, num_serie: dadosAtualizados.sn, codigo_local: codLocalEq, status: statusEquip
          }]);
        }
      }
    } catch (e) {}

    fecharModal();
    if (window.V3) {
      V3.toast(eraAlmox && !ficaAlmox ? `Equipamento transferido para ${novoLocal}!` : 'Item atualizado com sucesso!', 'success');
    }
    await carregarDadosDoBanco();
  } catch (error) {
    alert('Erro ao atualizar informações: ' + error.message);
  }
}

async function removerItemDoInventario(idItem) {
  if (!confirm('Tem certeza que deseja excluir este item do inventário?')) return;
  try {
    const item = inventario.find(i => String(i.id) === String(idItem));
    const { error } = await supabaseClient.from('inventario').delete().eq('id', idItem);
    if (error) throw error;
    if (item && item.sn && item.sn !== 'S/N' && item.sn !== 'SN') {
      try { await supabaseClient.from('equipamentos').delete().eq('num_serie', item.sn); } catch (e) {}
    }
    if (window.V3) V3.toast('Item removido com sucesso!', 'info');
    await carregarDadosDoBanco();
  } catch (error) {
    alert('Erro ao excluir: ' + error.message);
  }
}

function abrirFotoGrande(src) {
  const img = document.getElementById('imgGrande');
  const modal = document.getElementById('modalFotoGrande');
  if (img && modal) { img.src = src; modal.classList.add('active'); }
}

function fecharFotoGrande() {
  document.getElementById('modalFotoGrande')?.classList.remove('active');
}

// PDF VETORIAL 3.0
function gerarRelatorioPDF() {
  if (!itensFiltradosAtuais.length) {
    if (window.V3) V3.toast('Não há itens filtrados para gerar PDF.', 'warning');
    return;
  }
  const columns = [
    { header: 'Classe', dataKey: 'classe' },
    { header: 'Patrimônio', dataKey: 'pat' },
    { header: 'Nº Patr.', dataKey: 'numPat' },
    { header: 'Fabricante', dataKey: 'marca' },
    { header: 'Modelo', dataKey: 'modelo' },
    { header: 'Nº Série', dataKey: 'sn' },
    { header: 'Qtd', dataKey: 'qtd' },
    { header: 'Cód. Local', dataKey: 'local' },
    { header: 'Observações', dataKey: 'obs' }
  ];
  const rows = itensFiltradosAtuais.map(item => {
    const p = extrairPatrimonioENumero(item);
    return {
      classe: item.categoria || 'Outros',
      pat: p.patrimonio,
      numPat: p.numPatrimonio,
      marca: item.marca || '-',
      modelo: item.modelo || '-',
      sn: item.sn || 'S/N',
      qtd: String(item.quantidade ?? 1),
      local: item.local || '183',
      obs: item.observacoes || '-'
    };
  });

  V3.exportarPDF({
    title: 'Inventário Áudio & Vídeo (Local 183)',
    subtitle: 'Estoque físico disponível no Almoxarifado Multimídia',
    metaRight: `Categoria: ${filtroCategoriaAtivo}`,
    filename: `Inventario_AV_183_${new Date().toLocaleDateString('pt-BR').replace(/\//g, '-')}.pdf`,
    columns,
    rows,
    columnStyles: {
      classe: { cellWidth: 32 },
      pat: { cellWidth: 22, fontStyle: 'bold' },
      numPat: { cellWidth: 22, textColor: [2, 132, 199], fontStyle: 'bold' },
      marca: { cellWidth: 26 },
      modelo: { cellWidth: 48, fontStyle: 'bold' },
      sn: { cellWidth: 34, font: 'courier', fontSize: 6.8 },
      qtd: { cellWidth: 12, halign: 'center' },
      local: { cellWidth: 27 },
      obs: { cellWidth: 58 }
    }
  });
}

function exportarExcelInventario() {
  if (!itensFiltradosAtuais.length) {
    if (window.V3) V3.toast('Não há itens filtrados para exportar.', 'warning');
    return;
  }
  const header = ['Classe', 'Patrimônio', 'Nº Patrimônio', 'Fabricante', 'Modelo', 'Nº Série', 'Qtd', 'Cód. Local', 'Observações'];
  const rows = itensFiltradosAtuais.map(item => {
    const p = extrairPatrimonioENumero(item);
    return [item.categoria || 'Outros', p.patrimonio, p.numPatrimonio, item.marca || '', item.modelo || '', item.sn || 'S/N', item.quantidade ?? 1, item.local || '183', item.observacoes || ''];
  });
  V3.exportarExcel('Inventario_AV_183.xlsx', 'Inventario_183', [header, ...rows]);
}

async function duplicarItem(id) {
  const itemOriginal = inventario.find(item => String(item.id) === String(id));
  if (!itemOriginal) return;

  document.getElementById('categoria').value = itemOriginal.categoria || 'Outros';
  autoPreencherPatrimonio();
  const patInfo = extrairPatrimonioENumero(itemOriginal);
  if (patInfo.patrimonio && patInfo.patrimonio !== '-') document.getElementById('patrimonio').value = patInfo.patrimonio;
  document.getElementById('num_patrimonio').value = (patInfo.numPatrimonio && patInfo.numPatrimonio !== '-') ? patInfo.numPatrimonio : '';
  document.getElementById('marca').value = itemOriginal.marca || '';
  document.getElementById('modelo').value = itemOriginal.modelo || '';
  document.getElementById('sn').value = itemOriginal.sn ? `${itemOriginal.sn} (CÓPIA)` : 'S/N';
  document.getElementById('quantidade').value = itemOriginal.quantidade ?? 1;
  document.getElementById('local').value = itemOriginal.local || '01.03.21.007';
  document.getElementById('observacoes').value = itemOriginal.observacoes || '';
  document.getElementById('previewCadastro').innerHTML = itemOriginal.foto
    ? `<img src="${itemOriginal.foto}" style="max-width:80px;max-height:80px;border-radius:6px;">` : '';

  abrirModalCadastro();
}

