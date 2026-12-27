/**
 * IRRF da folha militar. A CBPM nunca deduz, e a pensão alimentícia só deduz com título:
 * quem chama informa apenas a previdência militar, os dependentes e a pensão com título.
 */
export {
    calculateStateMonthlyIncomeTax as calculateMilitaryMonthlyIncomeTax,
    calculateStateSeparateIncomeTax as calculateMilitarySeparateIncomeTax,
    type StateMonthlyIncomeTaxResult as MilitaryMonthlyIncomeTaxResult,
} from './stateIncomeTax';
