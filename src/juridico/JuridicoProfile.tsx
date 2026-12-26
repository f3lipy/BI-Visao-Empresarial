import React, { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { JuridicoWorkspace, LawyerProfile } from './types';
import {
  exportCasesCSV,
  exportDeadlinesCSV,
  exportJuridicoJSON,
} from './utils';

interface JuridicoProfileProps {
  workspace: JuridicoWorkspace;
  isDemo: boolean;
  onSaveProfile: (profile: LawyerProfile) => void;
  onResetWorkspace: () => void;
}

export const JuridicoProfile: React.FC<JuridicoProfileProps> = ({
  workspace,
  isDemo,
  onSaveProfile,
  onResetWorkspace,
}) => {
  const [form, setForm] = useState<LawyerProfile>(workspace.profile);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setForm(workspace.profile);
  }, [workspace.profile]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...form,
      name: form.name.trim(),
      oab: form.oab.trim(),
      firmName: form.firmName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      updatedAt: new Date().toISOString(),
    });
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 2400);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="font-display text-lg font-semibold text-neutral-900">
          Escritório e dados
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Configure as informações profissionais do advogado ou banca e exporte backups em CSV ou JSON.
        </p>
      </div>

      {/* Profile form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-neutral-200 rounded-lg p-5 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
          <span className="w-8 h-8 rounded-md bg-[#1f242e] text-amber-400 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              Perfil profissional
            </h3>
            <p className="text-[11px] text-neutral-500">
              {isDemo
                ? 'Modo demonstração: alterações ficam apenas na memória durante esta sessão.'
                : 'As alterações são salvas automaticamente na sua conta.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Nome do advogado(a)
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex.: Dra. Ana Beatriz Oliveira"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Registro OAB
            </label>
            <input
              type="text"
              value={form.oab}
              onChange={(e) => setForm({ ...form, oab: e.target.value })}
              placeholder="Ex.: SP 000.000"
              className="w-full px-3 py-2 text-sm font-mono border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Nome do escritório
            </label>
            <input
              type="text"
              value={form.firmName}
              onChange={(e) => setForm({ ...form, firmName: e.target.value })}
              placeholder="Ex.: Oliveira & Associados Advocacia"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              E-mail profissional
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="advocacia@escritorio.com.br"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Telefone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="(11) 3000-0000"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Cidade / Comarca principal
            </label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Ex.: São Paulo — SP"
              className="w-full px-3 py-2 text-sm border border-neutral-200 rounded-md focus:outline-none focus:border-amber-600"
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          {savedFlash && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
              <Check className="w-3.5 h-3.5" />
              Perfil salvo
            </span>
          )}
          <button
            type="submit"
            className="px-4 py-2 rounded-md bg-[#1f242e] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Salvar perfil
          </button>
        </div>
      </form>

      {/* Exportations */}
      <div className="bg-white border border-neutral-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-neutral-100">
          <span className="w-8 h-8 rounded-md bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              Exportação de dados
            </h3>
            <p className="text-[11px] text-neutral-500">
              Baixe cópias em planilha (CSV compatível com Excel) ou backup completo (JSON).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => exportCasesCSV(workspace)}
            className="p-3.5 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 text-left transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-teal-700 mb-2" />
            <div className="text-xs font-semibold text-neutral-900">Processos (CSV)</div>
            <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
              {workspace.cases.length} registros
            </div>
          </button>

          <button
            type="button"
            onClick={() => exportDeadlinesCSV(workspace)}
            className="p-3.5 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 text-left transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-700 mb-2" />
            <div className="text-xs font-semibold text-neutral-900">Prazos (CSV)</div>
            <div className="text-[11px] text-neutral-500 mt-0.5 tabular-nums">
              {workspace.deadlines.length} registros
            </div>
          </button>

          <button
            type="button"
            onClick={() => exportJuridicoJSON(workspace)}
            className="p-3.5 rounded-md border border-neutral-200 hover:border-amber-600 hover:bg-amber-50/40 text-left transition-colors"
          >
            <FileJson className="w-4 h-4 text-slate-700 mb-2" />
            <div className="text-xs font-semibold text-neutral-900">Backup completo (JSON)</div>
            <div className="text-[11px] text-neutral-500 mt-0.5">
              Todas as entidades
            </div>
          </button>
        </div>
      </div>

      {/* Reset / Clear workspace */}
      <div className="bg-white border border-neutral-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900">
            {isDemo ? 'Restaurar ambiente de demonstração' : 'Limpar dados jurídicos'}
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            {isDemo
              ? 'Recarrega os processos, clientes, agenda e prazos fictícios originais.'
              : 'Remove todos os registros locais do módulo jurídico nesta conta e começa em branco.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetWorkspace}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            isDemo
              ? 'border-neutral-300 text-neutral-800 hover:bg-neutral-100'
              : 'border-red-200 text-red-700 bg-red-50/50 hover:bg-red-50'
          }`}
        >
          {isDemo ? (
            <>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar demonstração</span>
            </>
          ) : (
            <>
              <Trash2 className="w-3.5 h-3.5" />
              <span>Começar em branco</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
