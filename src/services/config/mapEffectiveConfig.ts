import { AdjustmentScheduleConfig, EffectiveConfig, PrevidenciaComplementarPowerConfig, RemunerationModelPowerConfig } from './types';
import { CourtConfig, TaxTable, AdjustmentScheduleEntry, PrevidenciaComplementarConfig, RemunerationModelConfig } from '../../types';
import type { IrTableMetadata } from '../../types/irEa';
import { mapDailiesAbroad } from './mapDailiesAbroad';

const mapComplementaryConfig = (config: Omit<PrevidenciaComplementarPowerConfig, 'historical_rules'>): PrevidenciaComplementarConfig => ({
    enabled: Boolean(config.enabled),
    scope: config.scope ?? 'patrocinado',
    sponsoredRate: {
        min: Number(config.sponsored_rate?.min ?? 0),
        max: Number(config.sponsored_rate?.max ?? 0),
        step: Number(config.sponsored_rate?.step ?? 0),
        defaultRpc: Number(config.sponsored_rate?.default_rpc ?? 0),
    },
    facultativeRate: {
        minIfPositive: Number(config.facultative_rate?.min_if_positive ?? 0),
        max: config.facultative_rate?.max,
        step: config.facultative_rate?.step,
        default: Number(config.facultative_rate?.default ?? 0),
    },
    linkedRate: config.linked_rate,
    minimumUrpUnits: config.minimum_urp_units,
    urpByCompetence: config.urp_by_competence,
    urpSourcesByCompetence: config.urp_sources_by_competence,
    incidenceRules: config.incidence_rules,
    baseRule: config.base_rule ?? 'excedente_teto_rgps',
    includeThirteenth: Boolean(config.include_thirteenth),
    rubricCatalog: config.rubric_catalog?.map(rule => ({ id: rule.id, label: rule.label,
        classification: rule.classification, validFrom: rule.valid_from, validTo: rule.valid_to, source: rule.source })),
    costingDisclosure: {
        loadingNormal: config.costing_disclosure?.loading_normal,
        loadingFacultative: config.costing_disclosure?.loading_facultative,
        fcbeShareOfNormal: config.costing_disclosure?.fcbe_share_of_normal,
        adminRemidoAssistido: config.costing_disclosure?.admin_remido_assistido,
        effectiveFrom: config.costing_disclosure?.effective_from,
    },
    references: {
        regulamentoVersion: config.references?.regulamento_version,
        planoCusteioRef: config.references?.plano_custeio_ref,
    },
});

const toNumberKey = (key: string) => {
    const parsed = Number(key.replace(/[^\d.]/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
};

const pickLatestValue = (values?: Record<string, number>): number | undefined => {
    if (!values) return undefined;
    const entries = Object.entries(values);
    if (entries.length === 0) return undefined;

    const withNumericKeys = entries
        .map(([key, value]) => ({ key, value, numeric: toNumberKey(key) }))
        .filter((entry) => entry.numeric !== null) as Array<{ key: string; value: number; numeric: number }>;

    if (withNumericKeys.length > 0) {
        withNumericKeys.sort((a, b) => b.numeric - a.numeric);
        return withNumericKeys[0].value;
    }

    return entries[entries.length - 1][1];
};

const toMenuOptions = (values?: Record<string, number>) => {
    if (!values) return undefined;
    return Object.entries(values)
        .sort(([a], [b]) => {
            const aNum = toNumberKey(a);
            const bNum = toNumberKey(b);
            if (aNum !== null && bNum !== null) return bNum - aNum;
            return b.localeCompare(a);
        })
        .map(([label, value]) => ({ label, value }));
};

const pickCaseInsensitive = (obj: Record<string, any> | undefined, key: string) => {
    if (!obj) return undefined;
    if (key in obj) return obj[key];
    const found = Object.keys(obj).find((candidate) => candidate.toLowerCase() === key.toLowerCase());
    return found ? obj[found] : undefined;
};

const toAdjustmentSchedule = (schedule?: AdjustmentScheduleConfig) => {
    if (!schedule) return undefined;
    return Object.entries(schedule)
        .reduce<AdjustmentScheduleEntry[]>((acc, [key, entry]) => {
            const numeric = toNumberKey(key);
            if (numeric === null) return acc;
            const isVetoed = entry.vetoed ?? entry.status === 'vetoed';
            acc.push({
                period: numeric,
                percentage: entry.percentage,
                label: entry.label,
                date: entry.date,
                status: entry.status ?? (isVetoed ? 'vetoed' : 'promulgated'),
                status_source: entry.status_source,
                vetoed: isVetoed,
                veto_reference: entry.veto_reference
            });
            return acc;
        }, [])
        .sort((a, b) => a.period - b.period);
};

const mapRemunerationModel = (raw?: RemunerationModelPowerConfig): RemunerationModelConfig | undefined => {
    if (!raw?.type) return undefined;
    const rawAny = raw as unknown as Record<string, any>;
    const rawPts = raw.performance_points ?? rawAny.performancePoints;
    const performancePoints = rawPts ? {
        defaultPoints: Number(rawPts.default_points ?? rawPts.defaultPoints ?? 0),
        maxPoints: Number(rawPts.max_points ?? rawPts.maxPoints ?? 0),
        minPoints: rawPts.min_points ?? rawPts.minPoints,
        pointValue: rawPts.point_value ?? rawPts.pointValue,
        pointValuesByCargo: rawPts.point_values_by_cargo ?? rawPts.pointValuesByCargo,
        applyAdjustmentSchedule: rawPts.apply_adjustment_schedule ?? rawPts.applyAdjustmentSchedule,
        incidesOnPss: rawPts.incides_on_pss ?? rawPts.incidesOnPss,
        label: rawPts.label,
        shortLabel: rawPts.short_label ?? rawPts.shortLabel,
    } : undefined;
    return {
        type: raw.type,
        baseLabel: raw.base_label ?? rawAny.baseLabel,
        gratificationLabel: raw.gratification_label ?? rawAny.gratificationLabel,
        activityGratificationRate: raw.activity_gratification_rate ?? rawAny.activityGratificationRate,
        roundBaseBeforeGratification: Boolean(raw.round_base_before_gratification ?? rawAny.roundBaseBeforeGratification),
        performancePoints,
    };
};

export const mapEffectiveConfigToCourtConfig = (effective: EffectiveConfig): CourtConfig => {
    const salaryBases = effective.salary_bases;
    const salarySource = (salaryBases as any)?.salario ?? salaryBases ?? {};

    const historico_pss: Record<string, TaxTable> = {};
    if (effective.pss_tables) {
        Object.entries(effective.pss_tables).forEach(([key, table]) => {
            historico_pss[key] = {
                teto_rgps: table.ceiling,
                ...(table.valid_from ? { validFrom: table.valid_from } : {}),
                ...(table.valid_to ? { validTo: table.valid_to } : {}),
                faixas: table.rates.map((rate) => ({
                    min: rate.min,
                    max: rate.max ?? Infinity,
                    rate: rate.rate,
                })),
            };
        });
    }

    const historico_ir: Record<string, number> = {};
    const historico_ir_metadata: Record<string, IrTableMetadata> = {};
    const historico_ir_brackets: Record<string, Array<{ min: number; max: number; rate: number; deduction: number }>> = {};
    if (effective.ir_deduction) {
        Object.entries(effective.ir_deduction).forEach(([key, table]) => {
            historico_ir[key] = table.deduction;
            // Missing metadata remains missing: the EA engine must request review,
            // rather than infer legal validity or RRA deductions from a table name.
            if (table.valid_from && table.reference && table.rra) {
                historico_ir_metadata[key] = {
                    validFrom: table.valid_from,
                    ...(table.valid_to ? { validTo: table.valid_to } : {}),
                    reference: table.reference,
                    rra: table.rra,
                    ...(table.payroll ? { payroll: table.payroll } : {}),
                };
            }
            historico_ir_brackets[key] = (table.brackets || []).map((bracket) => ({
                min: bracket.min,
                max: bracket.max ?? Infinity,
                rate: bracket.rate,
                deduction: bracket.deduction,
            }));
        });
    }

    const salaryBasesNormalized: Record<string, Record<string, number>> = {};
    Object.entries(salarySource || {}).forEach(([cargo, padroes]) => {
        const lower = cargo.toLowerCase();
        if (lower === 'funcoes' || lower === 'funcoes_by_period') return;
        if (!padroes || typeof padroes !== 'object') return;
        salaryBasesNormalized[cargo] = padroes as Record<string, number>;
    });
    const funcoesBases =
        pickCaseInsensitive(salaryBases as any, 'funcoes') ??
        pickCaseInsensitive(salarySource, 'funcoes') ??
        {};
    const rawFuncoesByPeriod =
        pickCaseInsensitive(salaryBases as any, 'funcoes_by_period') ??
        pickCaseInsensitive(salarySource, 'funcoes_by_period');
    const funcoesByPeriod = rawFuncoesByPeriod && typeof rawFuncoesByPeriod === 'object'
        ? Object.entries(rawFuncoesByPeriod as Record<string, Record<string, number>>).reduce<Record<number, Record<string, number>>>((acc, [key, table]) => {
            const numeric = toNumberKey(key);
            if (numeric !== null && table && typeof table === 'object') {
                acc[numeric] = table;
            }
            return acc;
        }, {})
        : undefined;

    const activeDailiesTariff = effective.dailies_rules?.tariff_versions?.find(tariff => tariff.valid_to === null);

    return {
        orgSlug: effective.org_slug,
        orgName: effective.org_name,
        orgShortName: effective.org_short_name ?? undefined,
        orgSphere: effective.org_sphere,
        orgBranch: effective.org_branch,
        orgStatus: effective.org_status,
        orgDescription: effective.org_description,
        powerName: effective.power_name,
        capabilities: effective.org_capabilities,
        specificGratificationRates: effective.specific_gratification_rates,
        remunerationModel: mapRemunerationModel(effective.remuneration_model),
        constitutionalCeilingReference: effective.constitutional_ceiling_reference,
        constitutionalCeilingSubcap: effective.constitutional_ceiling_subcap,
        federalMaxBasicSalaryReference: effective.federal_max_basic_salary_reference,
        federalMinBasicSalaryReference: effective.federal_min_basic_salary_reference,
        gecc: effective.gecc_rules,
        birthAllowance: effective.birth_allowance_rules,
        healthPlan: effective.health_plan_rules,
        housingAllowance: effective.housing_allowance_rules,
        consignableMargin: effective.consignable_margin,
        federalOccupationalPay: effective.occupational_pay,
        federalDangerPay: effective.periculosidade_pay,
        dangerPayEnabled: effective.periculosidade_activation?.enabled === true,
        federalHardshipPay: effective.penosidade_pay,
        hardshipPayEnabled: effective.penosidade_activation?.enabled === true,
        nightShift: effective.adicional_noturno ? {
            enabled: effective.adicional_noturno.enabled === true,
            rate: Number(effective.adicional_noturno.rate ?? 0),
            reducedHourMinutes: Number(effective.adicional_noturno.reduced_hour_minutes ?? 0),
            weeklyHoursPresets: effective.adicional_noturno.weekly_hours_presets,
            blockForCommissioned: effective.adicional_noturno.block_for_commissioned !== false,
            applyToOvertime: effective.adicional_noturno.apply_to_overtime === true,
            normReference: effective.adicional_noturno.norm_reference,
        } : undefined,
        cjfOccupationalPay: effective.cjf_occupational_pay,
        analystC13Salary: effective.analyst_c13_salary,
        pjuOccupationalCeiling: effective.occupational_ceiling ?? effective.pju_occupational_ceiling,
        abateTetoRules: effective.abate_teto_rules,
        abateTetoActivation: effective.abate_teto_activation,
        commission: effective.commission_rules ? {
            enabled: effective.commission_rules.enabled === true,
            gas: effective.commission_rules.gas,
            dailiesFc: effective.commission_rules.dailies_fc ? {
                validFrom: effective.commission_rules.dailies_fc.valid_from,
                amount: effective.commission_rules.dailies_fc.amount,
                source: effective.commission_rules.dailies_fc.source,
            } : undefined,
            gaactaSource: effective.commission_rules.gaacta_source,
            compensatoryLeave: effective.commission_rules.compensatory_leave ? {
                validFrom: effective.commission_rules.compensatory_leave.valid_from,
                validTo: effective.commission_rules.compensatory_leave.valid_to,
                source: effective.commission_rules.compensatory_leave.source,
                documentedGross: effective.commission_rules.compensatory_leave.documented_gross,
                maxDays: effective.commission_rules.compensatory_leave.max_days,
                eligibleFunctions: effective.commission_rules.compensatory_leave.eligible_functions,
            } : undefined,
            versions: effective.commission_rules.versions?.map(version => ({
                validFrom: version.valid_from,
                validTo: version.valid_to,
                cjIntegral: { ...version.cj_integral },
                fc: { ...version.fc },
                cjOptionRate: version.cj_option_rate,
                ...(version.cj_option_cap_rate !== undefined ? { cjOptionCapRate: version.cj_option_cap_rate } : {}),
                source: version.source,
            })) ?? [],
        } : undefined,
        rgps: effective.rgps_tables ? {
            versions: effective.rgps_tables.versions?.map(version => ({
                validFrom: version.valid_from,
                validTo: version.valid_to,
                teto: version.teto,
                faixas: version.faixas?.map(bracket => ({ ...bracket })) ?? [],
                source: version.source,
            })) ?? [],
        } : undefined,
        retirementTaxExemption: effective.retirement_tax_exemption,
        minimumWage: effective.minimum_wage,
        // No fallback: an organ without a registered rule cannot offer this credit.
        transportIndemnity: effective.transport_indemnity,
        compensatoryLeaveRules: effective.compensatory_leave_rules,
        gaactaRules: effective.gaacta_rules,
        creditIncidenceRules: effective.credit_incidence_rules,
        adjustment_schedule: toAdjustmentSchedule(effective.adjustment_schedule),
        bases: {
            salario: salaryBasesNormalized,
            funcoes: funcoesBases,
            ...(funcoesByPeriod && Object.keys(funcoesByPeriod).length > 0 ? { funcoesByPeriod } : {}),
        },
        historico_pss,
        historico_ir,
        historico_ir_brackets,
        historico_ir_metadata,
        values: {
            food_allowance: pickLatestValue(effective.benefits?.auxilio_alimentacao),
            pre_school: pickLatestValue(effective.benefits?.auxilio_preescolar),
            deducao_dep: effective.dependent_deduction,
            cj1_integral_base: effective.cj1_integral_base,
        },
        menus: {
            food_allowance: toMenuOptions(effective.benefits?.auxilio_alimentacao),
            preschool_allowance: toMenuOptions(effective.benefits?.auxilio_preescolar),
        },
        dailies: effective.dailies_rules && effective.dailies_rules.enabled !== false && effective.org_capabilities?.dailies?.enabled !== false
            ? {
                enabled: effective.dailies_rules.enabled ?? true,
                branchId: (effective.dailies_rules as any)?.branch_id ?? (
                    effective.org_capabilities?.dailies?.normProfile === 'stm'
                        ? 'jmu'
                        : effective.org_capabilities?.dailies?.normProfile === 'cjf'
                            ? 'cjf'
                            : effective.org_capabilities?.dailies?.normProfile === 'mpu'
                                ? 'mpu'
                                : effective.org_branch ?? effective.org_slug
                ),
                orgSlug: effective.org_slug,
                embarkationMode: (effective.dailies_rules as any)?.embarkation_mode ?? effective.org_capabilities?.dailies?.embarkationMode,
                assistedAuthorities: (effective.dailies_rules as any)?.assisted_authorities ?? effective.org_capabilities?.dailies?.assistedAuthorities,
                defaultAssistedAuthority: (effective.dailies_rules as any)?.default_assisted_authority ?? effective.org_capabilities?.dailies?.defaultAssistedAuthority,
                normProfile: (effective.dailies_rules as any)?.norm_profile ?? effective.org_capabilities?.dailies?.normProfile,
                rates: activeDailiesTariff?.rates ?? effective.dailies_rules.rates ?? {},
                embarkationAdditional: activeDailiesTariff?.embarkation_additional ?? {
                    completo: effective.dailies_rules.embarkation_additional?.completo ?? 0,
                    metade: effective.dailies_rules.embarkation_additional?.metade ?? 0,
                },
                derivedFromMinister: {
                    enabled: !activeDailiesTariff && Boolean(effective.dailies_rules.derived_from_minister?.enabled),
                    ministerPerDiem: activeDailiesTariff?.minister_per_diem ??
                        Number(effective.dailies_rules.derived_from_minister?.minister_per_diem ?? 0),
                    ...(effective.dailies_rules.derived_from_minister?.reference_label
                        ? { referenceLabel: effective.dailies_rules.derived_from_minister.reference_label } : {}),
                    ...(effective.dailies_rules.derived_from_minister?.truncate_cents === true ? { truncateCents: true } : {}),
                    ratesPercentages: effective.dailies_rules.derived_from_minister?.rates_percentages ?? {},
                    embarkationPercentageFull: Number(effective.dailies_rules.derived_from_minister?.embarkation_percentage_full ?? 0),
                    embarkationPercentageHalf: effective.dailies_rules.derived_from_minister?.embarkation_percentage_half !== undefined
                        ? Number(effective.dailies_rules.derived_from_minister?.embarkation_percentage_half)
                        : undefined,
                    assistancePercentage: effective.dailies_rules.derived_from_minister?.assistance_percentage !== undefined
                        ? Number(effective.dailies_rules.derived_from_minister?.assistance_percentage)
                        : undefined,
                    fullTimeAccompanimentPercentage: effective.dailies_rules.derived_from_minister?.full_time_accompaniment_percentage !== undefined
                        ? Number(effective.dailies_rules.derived_from_minister?.full_time_accompaniment_percentage)
                        : undefined,
                },
                externalGloss: {
                    hospedagem: effective.dailies_rules.external_gloss?.hospedagem ?? 0,
                    alimentacao: effective.dailies_rules.external_gloss?.alimentacao ?? 0,
                    transporte: effective.dailies_rules.external_gloss?.transporte ?? 0,
                },
                ldoCap: {
                    allocateEmbarkationByDay: effective.dailies_rules.ldo_cap?.allocate_embarkation_by_day === true,
                    afterDiscountsByDay: effective.dailies_rules.ldo_cap?.after_discounts_by_day === true,
                    ...(effective.dailies_rules.ldo_cap?.additional_up_to_limit === true ? { additionalUpToLimit: true } : {}),
                    ...(effective.dailies_rules.ldo_cap?.after_discounts_total === true ? { afterDiscountsTotal: true } : {}),
                    ...(effective.dailies_rules.ldo_cap?.assisted_by_day === true ? { assistedByDay: true } : {}),
                    ...(effective.dailies_rules.ldo_cap?.earlier_limits?.length ? { earlierLimits: effective.dailies_rules.ldo_cap.earlier_limits
                        .map(item => ({ validTo: item.valid_to, perDiemLimit: Number(item.per_diem_limit) })) } : {}),
                    enabled: Boolean(activeDailiesTariff || effective.dailies_rules.ldo_cap?.enabled),
                    perDiemLimit: activeDailiesTariff?.per_diem_limit ??
                        Number(effective.dailies_rules.ldo_cap?.per_diem_limit ?? 0),
                },
                ...(effective.dailies_rules.embarkation_per_city === true ? { embarkationPerCity: true } : {}),
                embarkationLabel: effective.dailies_rules.embarkation_label,
                embarkationDescription: activeDailiesTariff?.embarkation_description ?? effective.dailies_rules.embarkation_description,
                discountRules: {
                    mandatoryBenefitDiscounts: effective.dailies_rules.discount_rules?.mandatory_benefit_discounts === true,
                    foodDivisor: Number(effective.dailies_rules.discount_rules?.food_divisor ?? 0),
                    transportDivisor: Number(effective.dailies_rules.discount_rules?.transport_divisor ?? 0),
                    excludeWeekendsAndHolidays: Boolean(effective.dailies_rules.discount_rules?.exclude_weekends_and_holidays),
                    holidays: Array.isArray(effective.dailies_rules.discount_rules?.holidays)
                        ? effective.dailies_rules.discount_rules!.holidays
                        : [],
                    halfDailyOnBusinessReturnDay: Boolean(effective.dailies_rules.discount_rules?.return_day_half_diem_business_day),
                    halfDiscountOnBusinessReturnDay: Boolean(effective.dailies_rules.discount_rules?.return_day_half_discount_business_day),
                    holidayCalendarLabel: effective.dailies_rules.discount_rules?.holiday_calendar_label,
                    holidayCalendarReference: effective.dailies_rules.discount_rules?.holiday_calendar_reference,
                    holidayCalendarVersion: effective.dailies_rules.discount_rules?.holiday_calendar_version,
                },
                rateReductions: effective.dailies_rules.rate_reductions?.map(({ server_only, embarkation_additional, ...item }) => ({
                    ...item, serverOnly: server_only === true, ...(embarkation_additional ? { embarkationAdditional: embarkation_additional } : {}),
                })),
                normativeInfo: effective.dailies_rules.normative_info || activeDailiesTariff
                    ? {
                        cardNotice: effective.dailies_rules.normative_info?.card_notice,
                        generalRuleLabel: effective.dailies_rules.normative_info?.general_rule_label,
                        branchRuleLabel: effective.dailies_rules.normative_info?.branch_rule_label,
                        localRuleLabel: activeDailiesTariff?.source ?? effective.dailies_rules.normative_info?.local_rule_label,
                        notes: effective.dailies_rules.normative_info?.notes,
                    }
                    : undefined,
                abroad: mapDailiesAbroad(effective.dailies_rules.abroad),
                ownVehicle: effective.dailies_rules.own_vehicle
                    ? {
                        requireAirCostComparison: effective.dailies_rules.own_vehicle.require_air_cost_comparison === true,
                        enabled: effective.dailies_rules.own_vehicle.enabled === true,
                        ratePerKm: Number(effective.dailies_rules.own_vehicle.rate_per_km ?? 0),
                        ...(effective.dailies_rules.own_vehicle.max_km_per_trip !== undefined
                            ? { maxKmPerTrip: Number(effective.dailies_rules.own_vehicle.max_km_per_trip) }
                            : {}),
                        source: effective.dailies_rules.own_vehicle.source,
                        notes: effective.dailies_rules.own_vehicle.notes,
                    }
                    : undefined,
            }
            : undefined,
        payrollRules: effective.payroll_rules
            ? {
                gajRate: effective.payroll_rules.gaj_rate,
                atsPercentageLimit: effective.payroll_rules.ats_percentage_limit,
                specificGratificationPssDefaults: effective.payroll_rules.specific_gratification_pss_defaults,
                specificGratificationRate: effective.payroll_rules.specific_gratification_rate,
                vrRateOnCj1: effective.payroll_rules.vr_rate_on_cj1,
                monthDayDivisor: effective.payroll_rules.month_day_divisor,
                overtimeMonthHours: effective.payroll_rules.overtime_month_hours,
                overtimeMultipliers: effective.payroll_rules.overtime_multipliers,
                transportWorkdays: effective.payroll_rules.transport_workdays,
                transportDiscountRate: effective.payroll_rules.transport_discount_rate,
                irrfTopRate: effective.payroll_rules.irrf_top_rate,
            }
            : undefined,
        aqRules: effective.aq_rules
            ? {
                mode: effective.aq_rules.mode,
                oldSystem: effective.aq_rules.old_system,
                newSystem: effective.aq_rules.new_system,
                trainingSetRate: effective.aq_rules.treinamento_coef,
                vrMultiples: effective.aq_rules.vr_multiples,
                percentOptions: effective.aq_rules.percent_options,
            }
            : undefined,
        previdenciaComplementar: effective.previdencia_complementar ? {
            ...mapComplementaryConfig(effective.previdencia_complementar),
            historicalRules: effective.previdencia_complementar.historical_rules?.map(rule => ({
                id: rule.id, validFrom: rule.valid_from, validTo: rule.valid_to, source: rule.source, tabelaPSS: rule.tabela_pss,
                configuration: mapComplementaryConfig(rule.configuration),
            })),
        } : undefined,
        militaryPayroll: effective.military_payroll_rules,
        ...(effective.state_civil_payroll_rules && {
            stateCivilPayroll: { rules: effective.state_civil_payroll_rules, positions: effective.state_civil_positions },
        }),
        careerCatalog: effective.career_catalog
            ? {
                noFunctionCode: effective.career_catalog.no_function_code,
                noFunctionLabel: effective.career_catalog.no_function_label,
                cargoLabels: effective.career_catalog.cargo_labels ?? {},
                ...(effective.career_catalog.rank_versions ? { rankVersions: effective.career_catalog.rank_versions } : {}),
            }
            : undefined,
    };
};
