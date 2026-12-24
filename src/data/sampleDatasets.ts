import type { BIWorkspace, DataRow, DataTable } from '../types/bi';

// Deterministic PRNG so sample datasets stay consistent across reloads
function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createRetailWorkspace(): BIWorkspace {
  const rand = createSeededRandom(202604);

  const products = [
    { ID_Produto: 'P001', Produto: 'Notebook Pro 14"', Categoria: 'Informática', Subcategoria: 'Notebooks', Preco_Unitario: 6490, Custo_Unitario: 4280 },
    { ID_Produto: 'P002', Produto: 'Monitor Ultrawide 34"', Categoria: 'Informática', Subcategoria: 'Monitores', Preco_Unitario: 3190, Custo_Unitario: 2050 },
    { ID_Produto: 'P003', Produto: 'Teclado Mecânico Sem Fio', Categoria: 'Periféricos', Subcategoria: 'Teclados', Preco_Unitario: 680, Custo_Unitario: 340 },
    { ID_Produto: 'P004', Produto: 'Mouse Ergonômico Vertical', Categoria: 'Periféricos', Subcategoria: 'Mouses', Preco_Unitario: 420, Custo_Unitario: 195 },
    { ID_Produto: 'P005', Produto: 'Cadeira Ergonômica Mesh', Categoria: 'Mobiliário', Subcategoria: 'Cadeiras', Preco_Unitario: 2450, Custo_Unitario: 1410 },
    { ID_Produto: 'P006', Produto: 'Mesa com Regulagem Elétrica', Categoria: 'Mobiliário', Subcategoria: 'Mesas', Preco_Unitario: 3290, Custo_Unitario: 1980 },
    { ID_Produto: 'P007', Produto: 'Headset com Cancelamento', Categoria: 'Áudio', Subcategoria: 'Headsets', Preco_Unitario: 1180, Custo_Unitario: 640 },
    { ID_Produto: 'P008', Produto: 'Webcam 4K Studio', Categoria: 'Áudio', Subcategoria: 'Câmeras', Preco_Unitario: 890, Custo_Unitario: 490 },
    { ID_Produto: 'P009', Produto: 'SSD NVMe 2TB', Categoria: 'Componentes', Subcategoria: 'Armazenamento', Preco_Unitario: 1090, Custo_Unitario: 690 },
    { ID_Produto: 'P010', Produto: 'Dock Station USB-C', Categoria: 'Periféricos', Subcategoria: 'Conectividade', Preco_Unitario: 960, Custo_Unitario: 520 },
  ];

  const clients = [
    { ID_Cliente: 'C01', Cliente: 'Grupo Atlântico', Segmento: 'Corporativo', Regiao: 'Sudeste', Estado: 'SP', Cidade: 'São Paulo' },
    { ID_Cliente: 'C02', Cliente: 'Bandeirantes Tech', Segmento: 'Corporativo', Regiao: 'Sudeste', Estado: 'SP', Cidade: 'Campinas' },
    { ID_Cliente: 'C03', Cliente: 'Carioca Digital', Segmento: 'PME', Regiao: 'Sudeste', Estado: 'RJ', Cidade: 'Rio de Janeiro' },
    { ID_Cliente: 'C04', Cliente: 'Serra Engenharia', Segmento: 'Corporativo', Regiao: 'Sudeste', Estado: 'MG', Cidade: 'Belo Horizonte' },
    { ID_Cliente: 'C05', Cliente: 'Sul América Log', Segmento: 'Corporativo', Regiao: 'Sul', Estado: 'PR', Cidade: 'Curitiba' },
    { ID_Cliente: 'C06', Cliente: 'Pampa Soluções', Segmento: 'PME', Regiao: 'Sul', Estado: 'RS', Cidade: 'Porto Alegre' },
    { ID_Cliente: 'C07', Cliente: 'Ilha Criativa', Segmento: 'Varejo', Regiao: 'Sul', Estado: 'SC', Cidade: 'Florianópolis' },
    { ID_Cliente: 'C08', Cliente: 'Norte Engenharia', Segmento: 'Corporativo', Regiao: 'Nordeste', Estado: 'BA', Cidade: 'Salvador' },
    { ID_Cliente: 'C09', Cliente: 'Recife Cloud', Segmento: 'PME', Regiao: 'Nordeste', Estado: 'PE', Cidade: 'Recife' },
    { ID_Cliente: 'C10', Cliente: 'Fortaleza Commerce', Segmento: 'Varejo', Regiao: 'Nordeste', Estado: 'CE', Cidade: 'Fortaleza' },
    { ID_Cliente: 'C11', Cliente: 'Planalto Consultoria', Segmento: 'Governo', Regiao: 'Centro-Oeste', Estado: 'DF', Cidade: 'Brasília' },
    { ID_Cliente: 'C12', Cliente: 'Cerrado Agro', Segmento: 'PME', Regiao: 'Centro-Oeste', Estado: 'GO', Cidade: 'Goiânia' },
    { ID_Cliente: 'C13', Cliente: 'Amazônia Sistemas', Segmento: 'Governo', Regiao: 'Norte', Estado: 'AM', Cidade: 'Manaus' },
    { ID_Cliente: 'C14', Cliente: 'Grão-Pará Varejo', Segmento: 'Varejo', Regiao: 'Norte', Estado: 'PA', Cidade: 'Belém' },
  ];

  const months = [
    { num: 1, name: 'Jan', q: 'T1', weight: 0.78 },
    { num: 2, name: 'Fev', q: 'T1', weight: 0.82 },
    { num: 3, name: 'Mar', q: 'T1', weight: 0.96 },
    { num: 4, name: 'Abr', q: 'T2', weight: 0.91 },
    { num: 5, name: 'Mai', q: 'T2', weight: 1.05 },
    { num: 6, name: 'Jun', q: 'T2', weight: 1.12 },
    { num: 7, name: 'Jul', q: 'T3', weight: 0.98 },
    { num: 8, name: 'Ago', q: 'T3', weight: 1.14 },
    { num: 9, name: 'Set', q: 'T3', weight: 1.08 },
    { num: 10, name: 'Out', q: 'T4', weight: 1.24 },
    { num: 11, name: 'Nov', q: 'T4', weight: 1.48 },
    { num: 12, name: 'Dez', q: 'T4', weight: 1.32 },
  ];

  const calendarRows: DataRow[] = [];
  for (const m of months) {
    for (const day of [5, 12, 19, 26]) {
      const dateStr = `2026-${String(m.num).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      calendarRows.push({
        Data: dateStr,
        Ano: 2026,
        Trimestre: m.q,
        Mes_Num: m.num,
        Mes: m.name,
      });
    }
  }

  const channels = ['E-commerce', 'Venda Direta', 'Parceiros', 'Marketplace'];
  const salesRows: DataRow[] = [];
  let saleIdx = 1;

  for (const m of months) {
    const rowCount = Math.round(18 + m.weight * 6);
    for (let i = 0; i < rowCount; i++) {
      const product = products[Math.floor(rand() * products.length)];
      // Slight regional weight toward Sudeste/Sul
      const cIdx = rand() < 0.42 ? Math.floor(rand() * 4) : Math.floor(rand() * clients.length);
      const client = clients[cIdx];
      const dayChoices = [5, 12, 19, 26];
      const day = dayChoices[Math.floor(rand() * dayChoices.length)];
      const dateStr = `2026-${String(m.num).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const channel =
        client.Segmento === 'Corporativo'
          ? rand() < 0.65
            ? 'Venda Direta'
            : 'Parceiros'
          : channels[Math.floor(rand() * channels.length)];

      const baseQty =
        client.Segmento === 'Corporativo'
          ? 2 + Math.floor(rand() * 6)
          : client.Segmento === 'Governo'
          ? 3 + Math.floor(rand() * 5)
          : 1 + Math.floor(rand() * 4);
      const qty = Math.max(1, Math.round(baseQty * (0.85 + m.weight * 0.25)));
      const discount = Number((rand() < 0.35 ? 0 : (rand() * 0.14)).toFixed(3));
      const gross = product.Preco_Unitario * qty;
      const revenue = Math.round(gross * (1 - discount));
      const cost = Math.round(product.Custo_Unitario * qty);
      const profit = revenue - cost;
      const margin = revenue > 0 ? Number((profit / revenue).toFixed(4)) : 0;

      salesRows.push({
        ID_Venda: `V-${String(saleIdx++).padStart(4, '0')}`,
        Data: dateStr,
        ID_Produto: product.ID_Produto,
        ID_Cliente: client.ID_Cliente,
        Canal: channel,
        Quantidade: qty,
        Desconto: discount,
        Receita: revenue,
        Custo: cost,
        Lucro: profit,
        Margem: margin,
      });
    }
  }

  const factTable: DataTable = {
    id: 'tbl_vendas',
    name: 'Fato_Vendas',
    description: 'Transações comerciais realizadas em 2026',
    isFact: true,
    position: { x: 420, y: 185 },
    columns: [
      { key: 'ID_Venda', label: 'ID Venda', type: 'text' },
      { key: 'Data', label: 'Data', type: 'date' },
      { key: 'ID_Produto', label: 'ID Produto', type: 'text' },
      { key: 'ID_Cliente', label: 'ID Cliente', type: 'text' },
      { key: 'Canal', label: 'Canal', type: 'text' },
      { key: 'Quantidade', label: 'Quantidade', type: 'number' },
      { key: 'Desconto', label: 'Desconto', type: 'percent' },
      { key: 'Receita', label: 'Receita', type: 'currency' },
      { key: 'Custo', label: 'Custo', type: 'currency' },
      { key: 'Lucro', label: 'Lucro', type: 'currency' },
      { key: 'Margem', label: 'Margem', type: 'percent' },
    ],
    rows: salesRows,
  };

  const productTable: DataTable = {
    id: 'tbl_produtos',
    name: 'Dim_Produtos',
    description: 'Catálogo de equipamentos e acessórios',
    position: { x: 60, y: 50 },
    columns: [
      { key: 'ID_Produto', label: 'ID Produto', type: 'text' },
      { key: 'Produto', label: 'Produto', type: 'text' },
      { key: 'Categoria', label: 'Categoria', type: 'text' },
      { key: 'Subcategoria', label: 'Subcategoria', type: 'text' },
      { key: 'Preco_Unitario', label: 'Preço Unitário', type: 'currency' },
    ],
    rows: products.map(({ ID_Produto, Produto, Categoria, Subcategoria, Preco_Unitario }) => ({
      ID_Produto,
      Produto,
      Categoria,
      Subcategoria,
      Preco_Unitario,
    })),
  };

  const clientTable: DataTable = {
    id: 'tbl_clientes',
    name: 'Dim_Clientes',
    description: 'Carteira de contas e localização geográfica',
    position: { x: 60, y: 310 },
    columns: [
      { key: 'ID_Cliente', label: 'ID Cliente', type: 'text' },
      { key: 'Cliente', label: 'Cliente', type: 'text' },
      { key: 'Segmento', label: 'Segmento', type: 'text' },
      { key: 'Regiao', label: 'Região', type: 'text' },
      { key: 'Estado', label: 'UF', type: 'text' },
      { key: 'Cidade', label: 'Cidade', type: 'text' },
    ],
    rows: clients,
  };

  const calendarTable: DataTable = {
    id: 'tbl_calendario',
    name: 'Dim_Calendario',
    description: 'Dimensão temporal mensal e trimestral',
    position: { x: 780, y: 185 },
    columns: [
      { key: 'Data', label: 'Data', type: 'date' },
      { key: 'Ano', label: 'Ano', type: 'number' },
      { key: 'Trimestre', label: 'Trimestre', type: 'text' },
      { key: 'Mes_Num', label: 'Nº Mês', type: 'number' },
      { key: 'Mes', label: 'Mês', type: 'text' },
    ],
    rows: calendarRows,
  };

  return {
    id: 'ws_retail_2026',
    name: 'Desempenho Comercial — Brasil 2026',
    description: 'Análise executiva de vendas, lucro, canais e desempenho regional',
    primaryFactTableId: 'tbl_vendas',
    tables: [factTable, productTable, clientTable, calendarTable],
    relationships: [
      {
        id: 'rel_prod',
        fromTableId: 'tbl_produtos',
        fromColumn: 'ID_Produto',
        toTableId: 'tbl_vendas',
        toColumn: 'ID_Produto',
        cardinality: '1:*',
        crossFilterDirection: 'single',
        active: true,
      },
      {
        id: 'rel_cli',
        fromTableId: 'tbl_clientes',
        fromColumn: 'ID_Cliente',
        toTableId: 'tbl_vendas',
        toColumn: 'ID_Cliente',
        cardinality: '1:*',
        crossFilterDirection: 'single',
        active: true,
      },
      {
        id: 'rel_cal',
        fromTableId: 'tbl_calendario',
        fromColumn: 'Data',
        toTableId: 'tbl_vendas',
        toColumn: 'Data',
        cardinality: '1:*',
        crossFilterDirection: 'single',
        active: true,
      },
    ],
    pages: [
      {
        id: 'page_overview',
        name: 'Visão Geral',
        visuals: [
          {
            id: 'v_kpi_rev',
            title: 'Receita Total',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
            compareLabel: 'Acumulado no período filtrado',
          },
          {
            id: 'v_kpi_profit',
            title: 'Lucro Bruto',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'Lucro',
            aggregation: 'sum',
            format: 'currency',
            color: '#0F766E',
            compareLabel: 'Receita líquida menos custo',
          },
          {
            id: 'v_kpi_margin',
            title: 'Margem Média',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'Margem',
            aggregation: 'avg',
            format: 'percent',
            color: '#1D4ED8',
            compareLabel: 'Média ponderada por pedido',
          },
          {
            id: 'v_kpi_orders',
            title: 'Pedidos Realizados',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'ID_Venda',
            aggregation: 'count',
            format: 'number',
            color: '#4F46E5',
            compareLabel: 'Transações distintas',
          },
          {
            id: 'v_area_month',
            title: 'Evolução da Receita Mensal',
            subtitle: 'Clique em um mês para filtrar o painel',
            type: 'area',
            colSpan: 8,
            height: 'md',
            xField: 'Mes',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
            sortBy: 'natural',
            showLabels: false,
          },
          {
            id: 'v_donut_region',
            title: 'Receita por Região',
            subtitle: 'Participação percentual',
            type: 'donut',
            colSpan: 4,
            height: 'md',
            xField: 'Regiao',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#0F766E',
            sortBy: 'valueDesc',
          },
          {
            id: 'v_bar_cat',
            title: 'Lucro por Categoria',
            subtitle: 'Comparativo entre linhas de produto',
            type: 'bar',
            colSpan: 6,
            height: 'md',
            xField: 'Categoria',
            yField: 'Lucro',
            aggregation: 'sum',
            format: 'currency',
            color: '#1D4ED8',
            sortBy: 'valueDesc',
            showLabels: true,
          },
          {
            id: 'v_hbar_prod',
            title: 'Principais Produtos por Receita',
            subtitle: 'Top 7 itens com maior faturamento',
            type: 'horizontalBar',
            colSpan: 6,
            height: 'md',
            xField: 'Produto',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#0F766E',
            sortBy: 'valueDesc',
            topN: 7,
            showLabels: true,
          },
        ],
      },
      {
        id: 'page_clients',
        name: 'Clientes e Canais',
        visuals: [
          {
            id: 'v_slicer_seg',
            title: 'Segmento',
            type: 'slicer',
            colSpan: 4,
            height: 'sm',
            xField: 'Segmento',
            aggregation: 'count',
            format: 'number',
            color: '#D97706',
          },
          {
            id: 'v_slicer_canal',
            title: 'Canal de Venda',
            type: 'slicer',
            colSpan: 4,
            height: 'sm',
            xField: 'Canal',
            aggregation: 'count',
            format: 'number',
            color: '#0F766E',
          },
          {
            id: 'v_slicer_trim',
            title: 'Trimestre',
            type: 'slicer',
            colSpan: 4,
            height: 'sm',
            xField: 'Trimestre',
            aggregation: 'count',
            format: 'number',
            color: '#1D4ED8',
          },
          {
            id: 'v_bar_uf',
            title: 'Receita por Estado (UF)',
            type: 'bar',
            colSpan: 6,
            height: 'md',
            xField: 'Estado',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#4F46E5',
            sortBy: 'valueDesc',
          },
          {
            id: 'v_scatter_margin',
            title: 'Receita vs. Lucro por Cliente',
            subtitle: 'Cada ponto representa uma conta',
            type: 'scatter',
            colSpan: 6,
            height: 'md',
            xField: 'Cliente',
            yField: 'Receita',
            y2Field: 'Lucro',
            aggregation: 'sum',
            y2Aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
          },
          {
            id: 'v_table_detail',
            title: 'Resumo de Contas e Pedidos',
            type: 'table',
            colSpan: 12,
            height: 'lg',
            xField: 'Cliente',
            yField: 'Receita',
            aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
            tableColumns: ['Cliente', 'Segmento', 'Regiao', 'Canal', 'Quantidade', 'Receita', 'Lucro'],
          },
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function createSaaSWorkspace(): BIWorkspace {
  const rand = createSeededRandom(99412);

  const plans = [
    { ID_Plano: 'PL1', Plano: 'Essencial', Categoria_Plano: 'Self-Service', Preco_Base: 290 },
    { ID_Plano: 'PL2', Plano: 'Profissional', Categoria_Plano: 'Crescimento', Preco_Base: 890 },
    { ID_Plano: 'PL3', Plano: 'Empresarial', Categoria_Plano: 'Corporativo', Preco_Base: 2400 },
    { ID_Plano: 'PL4', Plano: 'Sob Medida', Categoria_Plano: 'Corporativo', Preco_Base: 5600 },
  ];

  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const origins = ['Orgânico', 'Indicação', 'Mídia Paga', 'Outbound'];
  const regions = ['Sudeste', 'Sul', 'Nordeste', 'Centro-Oeste'];
  const statuses = ['Ativo', 'Ativo', 'Ativo', 'Ativo', 'Expansão', 'Cancelado'];

  const calendarRows: DataRow[] = months.map((m, idx) => ({
    Mes_Key: `2026-${String(idx + 1).padStart(2, '0')}`,
    Mes: m,
    Trimestre: `T${Math.floor(idx / 3) + 1}`,
    Ano: 2026,
  }));

  const subsRows: DataRow[] = [];
  let id = 1;
  months.forEach((m, idx) => {
    const count = 14 + Math.floor(idx * 0.8);
    for (let i = 0; i < count; i++) {
      const plan = plans[Math.floor(rand() * plans.length)];
      const status = statuses[Math.floor(rand() * statuses.length)];
      const seats = plan.Plano === 'Essencial' ? 2 + Math.floor(rand() * 4) : 5 + Math.floor(rand() * 20);
      const mrr = Math.round(plan.Preco_Base * (0.85 + rand() * 0.45));
      const churnRisk = status === 'Cancelado' ? 1 : Number((rand() * 0.25).toFixed(3));
      subsRows.push({
        ID_Assinatura: `ASS-${String(id++).padStart(4, '0')}`,
        Mes_Key: `2026-${String(idx + 1).padStart(2, '0')}`,
        ID_Plano: plan.ID_Plano,
        Origem: origins[Math.floor(rand() * origins.length)],
        Regiao: regions[Math.floor(rand() * regions.length)],
        Status: status,
        Usuarios: seats,
        MRR: mrr,
        Taxa_Churn: churnRisk,
      });
    }
  });

  return {
    id: 'ws_saas_2026',
    name: 'Métricas SaaS & Recorrência 2026',
    description: 'Acompanhamento de MRR, planos, canais de aquisição e retenção',
    primaryFactTableId: 'tbl_assinaturas',
    tables: [
      {
        id: 'tbl_assinaturas',
        name: 'Fato_Assinaturas',
        isFact: true,
        position: { x: 380, y: 170 },
        columns: [
          { key: 'ID_Assinatura', label: 'ID Assinatura', type: 'text' },
          { key: 'Mes_Key', label: 'Competência', type: 'text' },
          { key: 'ID_Plano', label: 'ID Plano', type: 'text' },
          { key: 'Origem', label: 'Origem', type: 'text' },
          { key: 'Regiao', label: 'Região', type: 'text' },
          { key: 'Status', label: 'Status', type: 'text' },
          { key: 'Usuarios', label: 'Usuários', type: 'number' },
          { key: 'MRR', label: 'MRR', type: 'currency' },
          { key: 'Taxa_Churn', label: 'Risco Churn', type: 'percent' },
        ],
        rows: subsRows,
      },
      {
        id: 'tbl_planos',
        name: 'Dim_Planos',
        position: { x: 60, y: 170 },
        columns: [
          { key: 'ID_Plano', label: 'ID Plano', type: 'text' },
          { key: 'Plano', label: 'Plano', type: 'text' },
          { key: 'Categoria_Plano', label: 'Categoria', type: 'text' },
          { key: 'Preco_Base', label: 'Preço Base', type: 'currency' },
        ],
        rows: plans,
      },
      {
        id: 'tbl_meses',
        name: 'Dim_Calendario',
        position: { x: 730, y: 170 },
        columns: [
          { key: 'Mes_Key', label: 'Competência', type: 'text' },
          { key: 'Mes', label: 'Mês', type: 'text' },
          { key: 'Trimestre', label: 'Trimestre', type: 'text' },
          { key: 'Ano', label: 'Ano', type: 'number' },
        ],
        rows: calendarRows,
      },
    ],
    relationships: [
      {
        id: 'rel_plano',
        fromTableId: 'tbl_planos',
        fromColumn: 'ID_Plano',
        toTableId: 'tbl_assinaturas',
        toColumn: 'ID_Plano',
        cardinality: '1:*',
        crossFilterDirection: 'single',
        active: true,
      },
      {
        id: 'rel_mes',
        fromTableId: 'tbl_meses',
        fromColumn: 'Mes_Key',
        toTableId: 'tbl_assinaturas',
        toColumn: 'Mes_Key',
        cardinality: '1:*',
        crossFilterDirection: 'single',
        active: true,
      },
    ],
    pages: [
      {
        id: 'page_saas_overview',
        name: 'Receita Recorrente',
        visuals: [
          {
            id: 's_kpi_mrr',
            title: 'MRR Total',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'MRR',
            aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
            compareLabel: 'Receita mensal recorrente',
          },
          {
            id: 's_kpi_avg',
            title: 'Ticket Médio',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'MRR',
            aggregation: 'avg',
            format: 'currency',
            color: '#0F766E',
            compareLabel: 'Por assinatura ativa',
          },
          {
            id: 's_kpi_users',
            title: 'Usuários Totais',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'Usuarios',
            aggregation: 'sum',
            format: 'number',
            color: '#1D4ED8',
            compareLabel: 'Assentos provisionados',
          },
          {
            id: 's_kpi_subs',
            title: 'Assinaturas',
            type: 'kpi',
            colSpan: 3,
            height: 'sm',
            yField: 'ID_Assinatura',
            aggregation: 'count',
            format: 'number',
            color: '#4F46E5',
            compareLabel: 'Contratos registrados',
          },
          {
            id: 's_line_mrr',
            title: 'Evolução de MRR por Mês',
            type: 'line',
            colSpan: 8,
            height: 'md',
            xField: 'Mes',
            yField: 'MRR',
            aggregation: 'sum',
            format: 'currency',
            color: '#D97706',
            sortBy: 'natural',
          },
          {
            id: 's_donut_plan',
            title: 'MRR por Plano',
            type: 'donut',
            colSpan: 4,
            height: 'md',
            xField: 'Plano',
            yField: 'MRR',
            aggregation: 'sum',
            format: 'currency',
            color: '#0F766E',
            sortBy: 'valueDesc',
          },
          {
            id: 's_bar_origin',
            title: 'Aquisição por Origem',
            type: 'bar',
            colSpan: 6,
            height: 'md',
            xField: 'Origem',
            yField: 'MRR',
            aggregation: 'sum',
            format: 'currency',
            color: '#1D4ED8',
            sortBy: 'valueDesc',
            showLabels: true,
          },
          {
            id: 's_hbar_status',
            title: 'Distribuição por Status',
            type: 'horizontalBar',
            colSpan: 6,
            height: 'md',
            xField: 'Status',
            yField: 'MRR',
            aggregation: 'sum',
            format: 'currency',
            color: '#0F766E',
            sortBy: 'valueDesc',
            showLabels: true,
          },
        ],
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}
