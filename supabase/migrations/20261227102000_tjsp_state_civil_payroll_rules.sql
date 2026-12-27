-- TJSP, fase 2, entrega 2b: cargos e regras da folha civil estadual no poder 'JUDICIARIO_SP'.
-- Totais oficiais (official_total_a) só servem para conferência. Pendências seguem src/docs/tjsp/PENDENCIAS_HOMOLOGACAO.md.
-- O órgão continua coming_soon e nenhum cálculo é habilitado. Reaplicar não muda nada.

BEGIN;

DO $tjsp_rules$
DECLARE
  item record;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  FOR item IN SELECT * FROM (VALUES
    ('state_civil_positions', $json${
      "versions": [
        {
          "valid_from": "2026-03-01",
          "valid_to": null,
          "source": "https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03a/rescnj215anexo03a202604.pdf",
          "commission_source": "https://www.tjsp.jus.br/Download/Portal/CanaisComunicacao/Transparencia/ResCNJ102_Default/Anexo03b/rescnj215anexo03b202604.pdf",
          "positions": [
            {
              "id": "administrador_judiciario",
              "label": "Administrador Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67},
                "gabinete": {"gj_percent": 817.3, "fixed_percent": 47.6, "official_total_a": 11028.82}
              }
            },
            {
              "id": "advogado_judiciario",
              "label": "Advogado Judiciário",
              "kind": "efetivo",
              "reference": "8-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1973.0, "fixed_percent": 132.5, "official_total_a": 23972.52}}
            },
            {
              "id": "analista_de_sistemas_judiciario",
              "label": "Analista de Sistemas Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67},
                "gabinete": {"gj_percent": 817.3, "fixed_percent": 47.6, "official_total_a": 11028.82}
              }
            },
            {
              "id": "analista_em_comunicacao_e_processamento_de_dados_judiciario",
              "label": "Analista em Comunicação e Processamento de Dados Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67},
                "gabinete": {"gj_percent": 817.3, "fixed_percent": 47.6, "official_total_a": 11028.82}
              }
            },
            {
              "id": "arquiteto_judiciario",
              "label": "Arquiteto Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67}}
            },
            {
              "id": "assistente_social_judiciario",
              "label": "Assistente Social Judiciário",
              "kind": "efetivo",
              "reference": "8J-CE",
              "weekly_hours": 30,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 817.2, "fixed_percent": 0.0, "official_total_a": 10570.65},
                "gabinete": {"gj_percent": 859.1, "fixed_percent": 47.6, "official_total_a": 11440.92}
              }
            },
            {
              "id": "auxiliar_de_administracao_publica_judiciario",
              "label": "Auxiliar de Administração Pública Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": null,
              "workplaces": {"geral": {"gj_percent": 650.1, "fixed_percent": 0.0, "official_total_a": 8940.17}}
            },
            {
              "id": "bibliotecario_judiciario",
              "label": "Bibliotecário Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67}}
            },
            {
              "id": "cirurgiao_dentista_judiciario",
              "label": "Cirurgião Dentista Judiciário",
              "kind": "efetivo",
              "reference": "13-CE",
              "weekly_hours": 20,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 933.1, "fixed_percent": 0, "fixed_amount": 392.81, "official_total_a": 12244.86}}
            },
            {
              "id": "contador_judiciario",
              "label": "Contador Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 702.5, "fixed_percent": 50.6, "official_total_a": 9941.7},
                "gabinete": {"gj_percent": 820.7, "fixed_percent": 54.8, "official_total_a": 11131.89}
              }
            },
            {
              "id": "enfermeiro_judiciario",
              "label": "Enfermeiro Judiciário",
              "kind": "efetivo",
              "reference": "12-CE",
              "weekly_hours": 30,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 850.8, "fixed_percent": 0, "fixed_amount": 392.81, "official_total_a": 11363.08}}
            },
            {
              "id": "engenheiro_judiciario",
              "label": "Engenheiro Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 666.4, "fixed_percent": 0.0, "official_total_a": 9098.67}}
            },
            {
              "id": "estatistico_judiciario",
              "label": "Estatístico Judiciário",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 817.3, "fixed_percent": 47.6, "official_total_a": 11028.82}}
            },
            {
              "id": "executivo_publico_judiciario",
              "label": "Executivo Público Judiciário",
              "kind": "efetivo",
              "reference": "8-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1054.9, "fixed_percent": 87.3, "official_total_a": 14605.67}}
            },
            {
              "id": "medico_judiciario",
              "label": "Médico Judiciário",
              "kind": "efetivo",
              "reference": "13-CE",
              "weekly_hours": 20,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 933.1, "fixed_percent": 0, "fixed_amount": 392.81, "official_total_a": 12244.86}}
            },
            {
              "id": "oficial_de_justica",
              "label": "Oficial de Justiça",
              "kind": "efetivo",
              "reference": "7-CE",
              "weekly_hours": 40,
              "required_education": "superior",
              "retej_percent": 31.74,
              "workplaces": {"geral": {"gj_percent": 702.0, "fixed_percent": 0.0, "official_total_a": 10276.04}}
            },
            {
              "id": "psicologo_judiciario",
              "label": "Psicólogo Judiciário",
              "kind": "efetivo",
              "reference": "8J-CE",
              "weekly_hours": 30,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 817.2, "fixed_percent": 0.0, "official_total_a": 10570.65},
                "gabinete": {"gj_percent": 859.1, "fixed_percent": 47.6, "official_total_a": 11440.92}
              }
            },
            {
              "id": "agente_de_fiscalizacao_judiciario",
              "label": "Agente de Fiscalização Judiciário",
              "kind": "efetivo",
              "reference": "4-CE",
              "weekly_hours": 40,
              "required_education": "medio",
              "workplaces": {
                "geral": {"gj_percent": 377.7, "fixed_percent": 0.0, "official_total_a": 5232.73},
                "gabinete": {"gj_percent": 648.0, "fixed_percent": 43.4, "official_total_a": 8283.04}
              }
            },
            {
              "id": "auxiliar_de_saude_judiciario",
              "label": "Auxiliar de Saúde Judiciário",
              "kind": "efetivo",
              "reference": "11-CE",
              "weekly_hours": 30,
              "required_education": "medio",
              "workplaces": {"geral": {"gj_percent": 424.5, "fixed_percent": 0, "fixed_amount": 392.81, "official_total_a": 5871.3}}
            },
            {
              "id": "escrevente_tecnico_judiciario",
              "label": "Escrevente Técnico Judiciário",
              "kind": "efetivo",
              "reference": "5-CE",
              "weekly_hours": 40,
              "required_education": "medio",
              "workplaces": {
                "geral": {"gj_percent": 495.1, "fixed_percent": 0.0, "official_total_a": 6782.54},
                "gabinete": {"gj_percent": 632.3, "fixed_percent": 43.4, "official_total_a": 8538.63}
              }
            },
            {
              "id": "tecnico_em_comunicacao_e_processamento_de_dados_judiciario",
              "label": "Técnico em Comunicação e Processamento de Dados Judiciário",
              "kind": "efetivo",
              "reference": "5-CE",
              "weekly_hours": 40,
              "required_education": "medio",
              "workplaces": {
                "geral": {"gj_percent": 584.3, "fixed_percent": 43.4, "official_total_a": 8071.89},
                "gabinete": {"gj_percent": 734.5, "fixed_percent": 74.0, "official_total_a": 9829.94}
              }
            },
            {
              "id": "tecnico_em_informatica_judiciario",
              "label": "Técnico em Informática Judiciário",
              "kind": "efetivo",
              "reference": "5-CE",
              "weekly_hours": 40,
              "required_education": "medio",
              "workplaces": {
                "geral": {"gj_percent": 584.3, "fixed_percent": 43.4, "official_total_a": 8071.89},
                "gabinete": {"gj_percent": 734.5, "fixed_percent": 74.0, "official_total_a": 9829.94}
              }
            },
            {
              "id": "agente_administrativo_judiciario",
              "label": "Agente Administrativo Judiciário",
              "kind": "efetivo",
              "reference": "3-CE",
              "weekly_hours": 40,
              "required_education": "fundamental",
              "workplaces": {
                "geral": {"gj_percent": 301.2, "fixed_percent": 0.0, "official_total_a": 4182.68},
                "gabinete": {"gj_percent": 472.1, "fixed_percent": 55.4, "official_total_a": 6383.15}
              }
            },
            {
              "id": "agente_de_seguranca_judiciario",
              "label": "Agente de Segurança Judiciário",
              "kind": "efetivo",
              "reference": "4-CE",
              "weekly_hours": 40,
              "required_education": "fundamental",
              "workplaces": {"geral": {"gj_percent": 415.7, "fixed_percent": 28.3, "official_total_a": 5877.41}}
            },
            {
              "id": "agente_de_servicos_judiciario",
              "label": "Agente de Serviços Judiciário",
              "kind": "efetivo",
              "reference": "1-CE",
              "weekly_hours": 40,
              "required_education": "fundamental",
              "workplaces": {
                "geral": {"gj_percent": 229.1, "fixed_percent": 0.0, "official_total_a": 3200.06},
                "gabinete": {"gj_percent": 388.7, "fixed_percent": 55.4, "official_total_a": 5290.66}
              }
            },
            {
              "id": "agente_operacional_judiciario",
              "label": "Agente Operacional Judiciário",
              "kind": "efetivo",
              "reference": "2-CE",
              "weekly_hours": 40,
              "required_education": "fundamental",
              "workplaces": {
                "geral": {"gj_percent": 283.7, "fixed_percent": 0.0, "official_total_a": 3968.78},
                "gabinete": {"gj_percent": 459.0, "fixed_percent": 55.4, "official_total_a": 6212.03}
              }
            },
            {
              "id": "auxiliar_judiciario_encarregado",
              "label": "Auxiliar Judiciário Encarregado",
              "kind": "comissao",
              "reference": "I-CC",
              "weekly_hours": 40,
              "required_education": null,
              "workplaces": {"geral": {"gj_percent": 342.4, "fixed_percent": 0.0, "official_total_a": 4811.6}}
            },
            {
              "id": "auxiliar_judiciario_chefe",
              "label": "Auxiliar Judiciário Chefe",
              "kind": "comissao",
              "reference": "II-CC",
              "weekly_hours": 40,
              "required_education": null,
              "workplaces": {
                "geral": {"gj_percent": 387.9, "fixed_percent": 0.0, "official_total_a": 5483.98},
                "gabinete": {"gj_percent": 573.7, "fixed_percent": 58.4, "official_total_a": 7858.5}
              }
            },
            {
              "id": "auxiliar_judiciario_encarregado_tecnico",
              "label": "Auxiliar Judiciário Encarregado Técnico",
              "kind": "comissao",
              "reference": "III-CC",
              "weekly_hours": 40,
              "required_education": null,
              "workplaces": {"geral": {"gj_percent": 397.8, "fixed_percent": 0.0, "official_total_a": 5594.69}}
            },
            {
              "id": "assistente_judiciario",
              "label": "Assistente Judiciário",
              "kind": "comissao",
              "reference": "IV-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 861.8, "fixed_percent": 181.5, "official_total_a": 12092.1}}
            },
            {
              "id": "auxiliar_de_gabinete_judiciario",
              "label": "Auxiliar de Gabinete Judiciário",
              "kind": "comissao",
              "reference": "IV-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 543.0, "fixed_percent": 42.2, "official_total_a": 7637.67}}
            },
            {
              "id": "oficial_de_gabinete_judiciario",
              "label": "Oficial de Gabinete Judiciário",
              "kind": "comissao",
              "reference": "V-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 691.7, "fixed_percent": 67.5, "official_total_a": 9813.14}}
            },
            {
              "id": "analista_tecnico_judiciario",
              "label": "Analista Técnico Judiciário",
              "kind": "comissao",
              "reference": "V-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 625.5, "fixed_percent": 42.2, "official_total_a": 8923.43},
                "gabinete": {"gj_percent": 801.3, "fixed_percent": 64.0, "official_total_a": 10844.83}
              }
            },
            {
              "id": "chefe_de_secao_judiciario",
              "label": "Chefe de Seção Judiciário",
              "kind": "comissao",
              "reference": "VI-CC",
              "weekly_hours": 40,
              "required_education": "medio",
              "workplaces": {
                "geral": {"gj_percent": 704.7, "fixed_percent": 28.3, "official_total_a": 9814.62},
                "gabinete": {"gj_percent": 904.0, "fixed_percent": 90.9, "official_total_a": 12361.25}
              }
            },
            {
              "id": "chefe_de_secao_tecnica_judiciario",
              "label": "Chefe de Seção Técnica Judiciário",
              "kind": "comissao",
              "reference": "VII-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 843.5, "fixed_percent": 96.0, "official_total_a": 12365.25},
                "gabinete": {"gj_percent": 1034.8, "fixed_percent": 108.1, "official_total_a": 14343.05}
              }
            },
            {
              "id": "supervisor_de_servico",
              "label": "Supervisor de Serviço",
              "kind": "comissao",
              "reference": "VIII-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 1133.0, "fixed_percent": 104.2, "official_total_a": 16077.31},
                "gabinete": {"gj_percent": 1198.2, "fixed_percent": 125.2, "official_total_a": 16915.49}
              }
            },
            {
              "id": "assistente_tecnico_de_gabinete_judiciario",
              "label": "Assistente Técnico de Gabinete Judiciário",
              "kind": "comissao",
              "reference": "IX-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1189.5, "fixed_percent": 104.2, "official_total_a": 16793.58}}
            },
            {
              "id": "assistente_juridico",
              "label": "Assistente Jurídico",
              "kind": "comissao",
              "reference": "IX-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1189.5, "fixed_percent": 104.2, "official_total_a": 16793.58}}
            },
            {
              "id": "coordenador",
              "label": "Coordenador",
              "kind": "comissao",
              "reference": "X-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 1248.7, "fixed_percent": 118.0, "official_total_a": 17573.05},
                "gabinete": {"gj_percent": 1309.4, "fixed_percent": 138.5, "official_total_a": 18362.62}
              }
            },
            {
              "id": "assistente_tecnico_judiciario",
              "label": "Assistente Técnico Judiciário",
              "kind": "comissao",
              "reference": "XI-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1305.6, "fixed_percent": 118.0, "official_total_a": 18328.69}}
            },
            {
              "id": "diretor",
              "label": "Diretor",
              "kind": "comissao",
              "reference": "XII-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {
                "geral": {"gj_percent": 1409.5, "fixed_percent": 132.5, "official_total_a": 19771.69},
                "gabinete": {"gj_percent": 1788.4, "fixed_percent": 139.1, "official_total_a": 23520.17}
              }
            },
            {
              "id": "assessor_tecnico_de_gabinete_judiciario",
              "label": "Assessor Técnico de Gabinete Judiciário",
              "kind": "comissao",
              "reference": "XIII-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1846.1, "fixed_percent": 132.5, "official_total_a": 24413.89}}
            },
            {
              "id": "secretario",
              "label": "Secretário",
              "kind": "comissao",
              "reference": "XIV-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 2410.3, "fixed_percent": 209.5, "official_total_a": 31847.1}}
            },
            {
              "id": "chefe_de_gabinete_judiciario",
              "label": "Chefe de Gabinete Judiciário",
              "kind": "comissao",
              "reference": "XIV-CC",
              "weekly_hours": 40,
              "required_education": "superior",
              "workplaces": {"geral": {"gj_percent": 1957.0, "fixed_percent": 140.9, "official_total_a": 26772.3}}
            }
          ]
        }
      ]
    }$json$::jsonb),
    ('state_civil_payroll_rules', $json${
      "first_competence": "2026-07",
      "reference_salary": {"reference": "1-CE", "grade": "A"},
      "pendencies": [
        {"id": "T-01", "message": "AQ estimado pelo grau inicial. Confira a rubrica 009.825."},
        {"id": "T-02", "message": "AQ estimado com a RETEJ na base."},
        {"id": "T-03", "message": "O comunicado da base previdenciária não cita o AQ pelo nome."},
        {"id": "T-04", "message": "Pode haver diferença de centavos."},
        {"id": "T-06", "message": "Informe o valor pago. O TJSP não divulgou tabela confirmada."},
        {"id": "T-07", "message": "O valor passa do limite. O corte não foi aplicado."},
        {"id": "T-08", "message": "Parcela sem fundamento confirmado. Fecha com a tabela oficial."},
        {"id": "T-09", "message": "O auxílio-saúde não foi incluído na base do IAMSPE. Confira o holerite."},
        {"id": "T-10", "message": "A folha inclui o AQ por orientação administrativa. A lei diz que nenhuma vantagem incide sobre ele."},
        {"id": "T-11", "message": "A divisão entre as parcelas é estimada."},
        {"id": "T-12", "message": "A contribuição sobre a insalubridade é discutida. Confira o holerite."},
        {"id": "T-13", "message": "Confira a composição em Personalizar."},
        {"id": "T-14", "message": "Reflexos estimados."},
        {"id": "T-15", "message": "Aguardando a tabela oficial de 2027."},
        {"id": "T-16", "message": "O ingresso até 23/06/2014 e a continuidade de vínculo mudam a resposta."},
        {"id": "T-17", "message": "Há decisões que mandam incluir."},
        {"id": "T-18", "message": "O pagamento depende de programa e saldo."},
        {"id": "T-19", "message": "O ressarcimento não entra no salário."},
        {"id": "T-20", "message": "Auxílios tratados como indenização, sem imposto."}
      ],
      "rubrics": [
        {
          "id": "padrao",
          "label": "Padrão",
          "code": ["001.001"],
          "nature": "permanente",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          }
        },
        {
          "id": "gj",
          "label": "Gratificação Judiciária",
          "code": ["004.800"],
          "nature": "permanente",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          }
        },
        {
          "id": "parcela_fixa",
          "label": "Outras parcelas da tabela",
          "code": [],
          "nature": "permanente",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-08", "service_time": "T-08", "sixth_part": "T-08", "spprev": "T-08", "thirteenth": "T-08", "vacation": "T-08"}
        },
        {
          "id": "diferenca_gabinete",
          "label": "Diferença de gabinete",
          "code": [],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-08", "service_time": "T-08", "sixth_part": "T-08", "spprev": "T-08", "thirteenth": "T-08", "vacation": "T-08"}
        },
        {
          "id": "retej",
          "label": "RETEJ",
          "code": ["004.856"],
          "nature": "permanente",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-02"}
        },
        {
          "id": "decimos",
          "label": "Décimos incorporados",
          "code": [],
          "nature": "incorporada",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          }
        },
        {
          "id": "diferenca_comissao",
          "label": "Diferença do cargo em comissão",
          "code": ["004.900"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "yes",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-11", "service_time": "T-11", "sixth_part": "T-11", "spprev": "T-11", "thirteenth": "T-11", "vacation": "T-11"}
        },
        {
          "id": "gdac",
          "label": "GDAC",
          "code": ["004.925"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "undecided",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-14", "spprev": "T-14", "thirteenth": "T-14", "vacation": "T-14"}
        },
        {
          "id": "pesquisador",
          "label": "Gratificação de Pesquisador",
          "code": ["004.920"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "undecided",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-14", "spprev": "T-14", "thirteenth": "T-14", "vacation": "T-14"}
        },
        {
          "id": "estenotipista",
          "label": "Gratificação de Estenotipista",
          "code": ["004.918"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "undecided",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-14", "spprev": "T-14", "thirteenth": "T-14", "vacation": "T-14"}
        },
        {
          "id": "representacao",
          "label": "Gratificação de representação",
          "code": ["005.840"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "undecided",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "average",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-14", "service_time": "T-14", "sixth_part": "T-14", "spprev": "T-14", "vacation": "T-14"}
        },
        {
          "id": "aq_permanente",
          "label": "AQ sobre parcelas permanentes",
          "code": ["009.825"],
          "nature": "permanente",
          "bases": {
            "qualification": "no",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"service_time": "T-10", "sixth_part": "T-10", "spprev": "T-03", "thirteenth": "T-13", "vacation": "T-13"}
        },
        {
          "id": "aq_incorporado",
          "label": "AQ sobre parcelas incorporadas",
          "code": ["009.827"],
          "nature": "incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"service_time": "T-10", "sixth_part": "T-10", "spprev": "T-03", "thirteenth": "T-13", "vacation": "T-13"}
        },
        {
          "id": "aq_nao_incorporado",
          "label": "AQ sobre parcelas não incorporadas",
          "code": ["009.826", "009.828"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "yes",
            "sixth_part": "yes",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"service_time": "T-10", "sixth_part": "T-10", "spprev": "T-03", "thirteenth": "T-13", "vacation": "T-13"}
        },
        {
          "id": "quinquenio_permanente",
          "label": "Quinquênios sobre parcelas permanentes",
          "code": ["009.823"],
          "nature": "permanente",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "yes",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          }
        },
        {
          "id": "quinquenio_nao_incorporado",
          "label": "Quinquênios sobre parcelas não incorporadas",
          "code": ["009.824"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "yes",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"sixth_part": "T-10", "spprev": "T-10", "thirteenth": "T-10", "vacation": "T-10"}
        },
        {
          "id": "sexta_permanente",
          "label": "Sexta-parte sobre parcelas permanentes",
          "code": ["010.812"],
          "nature": "permanente",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "yes",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          }
        },
        {
          "id": "sexta_nao_incorporada",
          "label": "Sexta-parte sobre parcelas não incorporadas",
          "code": ["010.813"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "yes",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"spprev": "T-10", "thirteenth": "T-10", "vacation": "T-10"}
        },
        {
          "id": "insalubridade",
          "label": "Adicional de insalubridade",
          "code": ["012.081", "012.082", "012.083"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "average",
            "vacation": "yes",
            "ceiling": "yes"
          },
          "pending": {"service_time": "T-12", "sixth_part": "T-12", "spprev": "T-12", "vacation": "T-12"}
        },
        {
          "id": "substituicao",
          "label": "Substituição",
          "code": ["011.001", "011.002"],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "undecided",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "option_off",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "average",
            "vacation": "option_off",
            "ceiling": "yes"
          },
          "pending": {"qualification": "T-11", "service_time": "T-11", "sixth_part": "T-11", "spprev": "T-11", "vacation": "T-11"}
        },
        {
          "id": "abono_permanencia",
          "label": "Abono de permanência",
          "code": [],
          "nature": "nao_incorporada",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "yes",
            "irrf": "yes",
            "thirteenth": "option_off",
            "vacation": "option_off",
            "ceiling": "pending"
          },
          "pending": {"thirteenth": "T-17", "vacation": "T-17", "ceiling": "T-17"}
        },
        {
          "id": "alimentacao",
          "label": "Auxílio-alimentação",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"irrf": "T-20", "ceiling": "T-07"}
        },
        {
          "id": "transporte",
          "label": "Auxílio-transporte",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"irrf": "T-20", "ceiling": "T-07"}
        },
        {
          "id": "saude",
          "label": "Auxílio-saúde",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"spprev": "T-09", "iamspe": "T-09", "irrf": "T-20", "ceiling": "T-07", "vacation": "T-13"}
        },
        {
          "id": "creche",
          "label": "Auxílio creche-escola",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"spprev": "T-09", "iamspe": "T-09", "irrf": "T-20", "ceiling": "T-07", "vacation": "T-13"}
        },
        {
          "id": "filho_deficiencia",
          "label": "Auxílio a filho com deficiência",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"spprev": "T-09", "iamspe": "T-09", "irrf": "T-20", "ceiling": "T-07", "vacation": "T-13"}
        },
        {
          "id": "pecunia",
          "label": "Licença-prêmio e férias em dinheiro",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "pending"
          },
          "pending": {"iamspe": "T-18", "irrf": "T-18", "ceiling": "T-18", "spprev": "T-18"}
        },
        {
          "id": "diligencias",
          "label": "Ressarcimento de diligências",
          "code": [],
          "nature": "indenizatoria",
          "bases": {
            "qualification": "no",
            "service_time": "no",
            "sixth_part": "no",
            "spprev": "no",
            "iamspe": "no",
            "irrf": "no",
            "thirteenth": "no",
            "vacation": "no",
            "ceiling": "no"
          },
          "pending": {"irrf": "T-19", "ceiling": "T-07", "spprev": "T-19", "iamspe": "T-19"}
        }
      ],
      "cents_rounding": {"default": "half_up", "truncate": ["gj", "parcela_fixa", "gdac", "pesquisador", "estenotipista"], "pending_id": "T-04"},
      "qualification": {
        "rubrics": {"permanente": "009.825", "nao_incorporada": "009.826"},
        "grade_reference": {"default": "initial", "pending_id": "T-01"},
        "includes_retej": {"default": true, "pending_id": "T-02"},
        "versions": [
          {
            "valid_from": "2026-06-01",
            "valid_to": null,
            "rates": {"graduacao": 7.5, "especializacao": 10, "mestrado": 15, "doutorado": 20},
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2026/lei.complementar-1441-05.05.2026.html"
          }
        ]
      },
      "service_time": {
        "reflects_qualification": {"default": true, "pending_id": "T-10"},
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "quinquennium_years": 5,
            "quinquennium_percent": 5,
            "sixth_part_years": 20,
            "sixth_part_divisor": 6,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html"
          }
        ]
      },
      "gratifications": {
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "items": [
              {
                "id": "gdac",
                "percent": 121.0,
                "eligible_position_ids": ["agente_administrativo_judiciario", "agente_de_servicos_judiciario", "agente_operacional_judiciario"],
                "workplaces": ["geral"]
              },
              {"id": "pesquisador", "percent": 123.4},
              {"id": "estenotipista", "percent": 259.1}
            ],
            "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1"
          }
        ]
      },
      "representation": {
        "pending_id": "T-14",
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "percent": 100,
            "eligible_position_ids": ["escrevente_tecnico_judiciario"],
            "source": "https://www.tjsp.jus.br/download/Portal/RelatorioDeGestao/2025/anexo_sgp-folha_de_pagamento_e_aux%C3%ADlios.pdf?d=638987348001616723"
          }
        ]
      },
      "hazard_pay": {
        "pending_id": "T-12",
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "degrees": {"minimo": 196.38, "medio": 392.81, "maximo": 785.67},
            "source": "https://www.sggd.sp.gov.br/sgp/normas_e_legislacao/policial"
          }
        ]
      },
      "reference_unit": {
        "label": "UFESP",
        "versions": [
          {
            "valid_from": "2025-07-01",
            "valid_to": "2025-12-31",
            "value": 37.02,
            "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2024-202412171127533199782566"
          },
          {
            "valid_from": "2026-01-01",
            "valid_to": "2026-12-31",
            "value": 38.42,
            "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2025-2025121711283431991534291"
          },
          {
            "valid_from": "2027-01-01",
            "valid_to": "2027-12-31",
            "value": 40.07,
            "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-89-de-17-de-dezembro-de-2026-2026121711283431992366645"
          }
        ]
      },
      "pension": {
        "rounding": "total",
        "versions": [
          {
            "valid_from": "2026-01-01",
            "valid_to": "2026-12-31",
            "brackets": [
              {"up_to": 1621.0, "rate": 11},
              {"up_to": 4174.58, "rate": 12, "ufesp_units": 108.6563},
              {"up_to": 8475.55, "rate": 14},
              {"up_to": null, "rate": 16}
            ],
            "source": "https://do-api-publication-pdf.doe.sp.gov.br/v1/editions/9cfedd78-9fb5-4df4-aad3-7fbc627bc6e2#page=43"
          }
        ]
      },
      "complementary_pension": {
        "pending_id": "T-16",
        "versions": [
          {
            "valid_from": "2026-01-01",
            "valid_to": null,
            "max_rate_percent": 7.5,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html"
          }
        ]
      },
      "health_contribution": {
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "senior_age": 59,
            "member": {"base": 2, "senior": 3},
            "beneficiary": {"base": 0.5, "senior": 1},
            "aggregate": {"base": 2, "senior": 3},
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-257-29.05.1970.html"
          }
        ]
      },
      "benefits": {
        "food": {
          "versions": [
            {
              "valid_from": "2026-06-01",
              "valid_to": null,
              "daily_amount": 95.0,
              "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4465&idVolume=4465&pagina=1#page=2"
            }
          ]
        },
        "transport": {
          "versions": [
            {
              "valid_from": "2026-04-01",
              "valid_to": null,
              "daily_amount": 18.8,
              "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1#page=5"
            }
          ]
        },
        "health": {
          "versions": [
            {
              "valid_from": "2026-07-01",
              "valid_to": null,
              "age_bands": [
                {"max_age": 18, "amount": 783},
                {"max_age": 23, "amount": 815},
                {"max_age": 28, "amount": 826},
                {"max_age": 33, "amount": 846},
                {"max_age": 38, "amount": 854},
                {"max_age": 43, "amount": 885},
                {"max_age": 48, "amount": 901},
                {"max_age": 53, "amount": 1338},
                {"max_age": 58, "amount": 1368},
                {"max_age": null, "amount": 1450}
              ],
              "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4488&idVolume=4488&pagina=1#page=2"
            }
          ]
        },
        "childcare": {
          "versions": [
            {
              "valid_from": "2026-07-01",
              "valid_to": null,
              "amount": 855.0,
              "disability_amount": 1282.5,
              "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4487&idVolume=4487&pagina=1#page=2"
            }
          ]
        }
      },
      "thirteenth": {
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "advance_percent": 50,
            "min_days_per_month": 15,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html"
          }
        ]
      },
      "vacation": {
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "third_divisor": 3,
            "max_periods": 3,
            "min_period_days": 10,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1437-23.12.2025.html"
          }
        ]
      },
      "substitution": {
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "month_day_divisor": 30,
            "source": "https://www.tjsp.jus.br/Download/Portal/Biblioteca/Biblioteca/Legislacao/RegulamentoInternoServidoresTJSP.pdf"
          }
        ]
      },
      "permanence_allowance": {
        "versions": [
          {
            "valid_from": "2026-01-01",
            "valid_to": null,
            "restricted_position_ids": ["agente_administrativo_judiciario", "agente_de_servicos_judiciario", "agente_operacional_judiciario"],
            "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4352&idVolume=4352&pagina=1#page=3"
          }
        ]
      },
      "leave_cash": {
        "pending_id": "T-18",
        "versions": [
          {
            "valid_from": "2026-03-01",
            "valid_to": null,
            "month_day_divisor": 30,
            "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1968/compilacao-lei-10261-28.10.1968.html"
          }
        ]
      },
      "warrant_reimbursement": {
        "pending_id": "T-19",
        "eligible_position_ids": ["oficial_de_justica"],
        "versions": [
          {
            "valid_from": "2026-05-01",
            "valid_to": null,
            "displacement_units": 3,
            "no_displacement_units": 1,
            "officer_share": 0.95,
            "source": "https://www.tjsp.jus.br/Corregedoria/Comunicados/NSCGJTomoICompilada"
          }
        ]
      }
    }$json$::jsonb)
  ) AS entries(config_key, config_value)
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.power_config
      WHERE power_name = 'JUDICIARIO_SP' AND config_key = item.config_key AND valid_to IS NULL
    ) THEN
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      VALUES ('JUDICIARIO_SP', item.config_key, item.config_value, DATE '2026-03-01', NULL);
    END IF;
  END LOOP;
END
$tjsp_rules$;

COMMIT;
