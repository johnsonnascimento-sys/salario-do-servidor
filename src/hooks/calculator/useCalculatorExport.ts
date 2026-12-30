import { useState } from 'react';
import { exportToPDF, exportToExcel } from '../../services/exportService';
import { trackSimulatorMilestone } from '../../utils/analyticsPrivacy';
import type { CalculatorState, CourtConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';

const PIX_SESSION_KEY = 'payslip-export-pix-shown';
let showedPixInPage = false;

function firstExportOfSession() {
    if (showedPixInPage) return false;
    showedPixInPage = true;
    try {
        if (sessionStorage.getItem(PIX_SESSION_KEY)) return false;
        sessionStorage.setItem(PIX_SESSION_KEY, '1');
    } catch {
        // Com o armazenamento bloqueado, a página ainda lembra que já ofereceu o Pix.
    }
    return true;
}

export type ExportFormat = 'pdf' | 'excel';

export function useCalculatorExport() {
    const [donationModalOpen, setDonationModalOpen] = useState(false);
    const [failedExport, setFailedExport] = useState<ExportFormat | null>(null);

    const download = (
        format: ExportFormat,
        state: CalculatorState,
        resultRows: PayslipResultRow[],
        courtConfig: CourtConfig | null,
    ) => {
        setFailedExport(null);
        try {
            const exportFile = format === 'pdf' ? exportToPDF : exportToExcel;
            exportFile(state, resultRows, courtConfig);
            trackSimulatorMilestone(courtConfig?.orgSlug, format);
            // A rotina de exportação dispara o download antes da oferta de apoio.
            if (firstExportOfSession()) window.setTimeout(() => setDonationModalOpen(true), 0);
        } catch {
            setFailedExport(format);
        }
    };

    return { donationModalOpen, setDonationModalOpen, failedExport, download };
}
