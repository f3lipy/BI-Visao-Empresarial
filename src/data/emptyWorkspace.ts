import type { BIWorkspace } from '../types/bi';

/**
 * Returns a completely blank BI workspace for real authenticated accounts.
 */
export function createBlankWorkspace(): BIWorkspace {
  const now = Date.now();
  return {
    id: `ws_${now}`,
    name: 'Novo Relatório',
    description: 'Espaço de trabalho em branco',
    primaryFactTableId: '',
    tables: [],
    relationships: [],
    pages: [
      {
        id: `page_${now}`,
        name: 'Página 1',
        visuals: [],
      },
    ],
    updatedAt: new Date(now).toISOString(),
  };
}
