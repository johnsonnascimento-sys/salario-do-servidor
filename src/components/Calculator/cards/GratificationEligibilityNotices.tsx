import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { CalculatorState } from '../../../types';

export function GratificationEligibilityNotices({ type, funcao, hasActiveFunction, isMpuNorm, functionLocation = 'em Dados Básicos' }: {
    type: CalculatorState['gratEspecificaTipo'];
    funcao: string;
    hasActiveFunction: boolean;
    isMpuNorm: boolean;
    functionLocation?: string;
}) {
    return <>
        {isMpuNorm && (type === 'pericia' || type === 'projeto') && (
            <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-body-xs leading-relaxed text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <p><strong>Vedação legal (Lei nº 13.316/2016, art. 16, § 1º):</strong> as gratificações de Perícia e de Projeto não podem ser percebidas cumulativamente entre si nem com o pagamento de horas extras{type === 'pericia' ? '; a de Perícia é exclusiva de Analista do MPU' : ''}.</p>
            </div>
        )}
        {hasActiveFunction && (type === 'gae' || type === 'gas') && (
            <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-body-xs leading-relaxed text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200"
            >
                <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <div className="space-y-1">
                        <p className="font-semibold">
                            Atenção: há função ou cargo em comissão selecionado {functionLocation} ({funcao.toUpperCase()}).
                        </p>
                        {type === 'gae' ? (
                            <p>
                                <strong>Vedação legal (Lei nº 11.416/2006, art. 16, § 2º):</strong> é vedada a percepção da GAE pelo servidor designado para o exercício de função comissionada (FC) ou nomeado para cargo em comissão (CJ). Confira o enquadramento antes de concluir a simulação.
                            </p>
                        ) : isMpuNorm ? (
                            <p>
                                <strong>Requisito legal (Lei nº 13.316/2016, art. 17 e Lei nº 15.373/2026):</strong> a GAS no MPU é devida ao servidor no exercício de atribuições de segurança e lotado em unidade da Polícia Institucional do MPU. Confira o enquadramento.
                            </p>
                        ) : (
                            <p>
                                <strong>Vedação legal (Lei nº 11.416/2006, art. 17, § 2º — Lei nº 15.285/2025):</strong> é vedada a percepção da GAS pelo servidor designado para o exercício de função comissionada (FC) ou nomeado para cargo em comissão (CJ), salvo aqueles que estejam exercendo atribuições de segurança institucional e com lotação nas unidades de segurança do Poder Judiciário. Verifique se o caso se enquadra na exceção legal.
                            </p>
                        )}
                    </div>
                </div>
            </div>
        )}
    </>;
}
