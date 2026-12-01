# Decisions for Italy's next general election (AIPD-405), due by Dec. 22, 2027, applied by
# tools/import_international.py to documents/research/italy-results.json and italy-positions.json.
# Coding follows documents/coding-review/coding-guide.md (codebook 1.0, guide rc2). Blocs follow each party's European
# Parliament group; Azione has no MEPs but belongs to the Renew Europe party, so centre. Records cover a party's
# leader, spokespeople, ministers and party bills (the text names the speaker when it is not the leader).

RACE = {
    'id': 'it-general-2027', 'code': 'gen', 'country': 'IT', 'electionId': 'it-2027-general',
    'office': 'Parliament', 'cycle': 2027, 'status': 'upcoming', 'electionDate': '2027-12-22',
    'electionDateNote': 'No date set yet; latest legal date',
    'seat': {'type': 'chamber', 'note': ('All 400 deputies and 200 senators, under the electoral law the Chamber approved on '
                                         'Oct. 8, 2026; Giorgia Meloni\'s centre-right coalition governs.')},
    'nomineesSource': ("Party leaders as reported; Italy has no formal prime-ministerial candidacy. Records cover each party's "
                       "leader, spokespeople, ministers and party bills. Alleanza Verdi e Sinistra and Italia Viva are not yet "
                       "tracked: no dated AI or data center positions were found."),
    'tracked': ['FdI', 'PD', 'M5S', 'FI', 'Lega', 'Az'],
    'epGroups': {'FdI': 'ECR', 'PD': 'S&D', 'M5S': 'The Left', 'FI': 'EPP', 'Lega': 'Patriots'},
    'blocs': {'Az': 'centre'},
}

GOV = [{'name': 'Council of Ministers (Meloni government)', 'party': 'Fratelli d\'Italia-led coalition', 'bloc': 'right',
        'role': 'sponsor', 'linkedCandidateId': None}]


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


DECISIONS = {
    'p0': {'questionType': 'up-to-three'},
    'p1': {'skip': True},   # Eurobarometer: what the European Parliament should prioritise, not a national vote question

    # Fratelli d'Italia (Giorgia Meloni)
    's0': {'coding': c('balanced', ['federal'], ['funding'], ['innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'categories': ['ai-innovation', 'ai-comprehensive']},
    's1': {'kind': 'action', 'coding': c('balanced', ['federal', 'international'], ['bans', 'liability'], ['safety', 'deepfakes-elections', 'child-safety'], 'legislative-action', 'reported'),
           'stances': {'harmful-content': 'supports-rules', 'safety-rules': 'targeted-binding'},
           'categories': ['ai-comprehensive', 'ai-deepfakes', 'ai-child-safety']},
    's2': {'kind': 'action', 'coding': c('innovation-first', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
           'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-permitting']},
    # Partito Democratico (Elly Schlein)
    's3': {'coding': c('balanced', ['federal', 'international'], ['funding'], ['innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'categories': ['ai-innovation', 'ai-sovereignty']},
    's4': {'coding': c('balanced', ['federal'], ['voluntary-standards'], ['deepfakes-elections'], 'concrete-proposal', 'reported'),
           'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-deepfakes']},
    's5': {'kind': 'action', 'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-local-control', 'dc-economy-jobs']},
    # Movimento 5 Stelle (Giuseppe Conte)
    's6': {'skip': True},   # only the paper's title was found
    's7': {'kind': 'action', 'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'legislative-action', 'bill'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-water-environment', 'dc-local-control']},
    's8': {'coding': c('balanced', ['federal'], [], ['safety'], 'stated-principle', 'reported'),
           'categories': ['ai-comprehensive']},
    # Forza Italia (Antonio Tajani)
    's9': {'coding': c('balanced', ['international'], [], ['safety', 'labor', 'innovation-competitiveness'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-comprehensive', 'ai-workers']},
    's10': {'coding': c('innovation-first', ['federal'], [], ['energy-data-centers'], 'stated-principle', 'reported'),
            'categories': ['dc-ratepayer']},
    # Lega (Matteo Salvini)
    's11': {'coding': c('balanced', ['federal'], [], ['deepfakes-elections'], 'stated-principle', 'reported'),
            'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-deepfakes']},
    's12': {'coding': c('innovation-first', ['federal', 'state'], [], ['energy-data-centers'], 'concrete-proposal', 'reported'),
            'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-ratepayer']},
    's13': {'kind': 'action', 'coding': c('innovation-first', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
            'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-permitting']},
    # Azione (Carlo Calenda)
    's14': {'kind': 'action', 'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-permitting', 'dc-local-control']},

    # Laws and official actions
    'it-2025-legge-132': {'sponsors': GOV,
                          'coding': c('balanced', ['federal', 'international'], ['bans', 'liability', 'funding'], ['safety', 'deepfakes-elections', 'child-safety'], 'legislative-action', 'bill'),
                          'categories': ['ai-comprehensive', 'ai-deepfakes', 'ai-child-safety']},
    'it-2026-dlgs-160': {'sponsors': GOV,
                         'coding': c('balanced', ['federal'], ['liability'], ['safety', 'privacy'], 'legislative-action', 'bill'),
                         'categories': ['ai-privacy-surveillance', 'ai-comprehensive']},
    'it-2026-dlgs-179': {'sponsors': GOV,
                         'coding': c('balanced', ['federal', 'international'], ['liability', 'audits'], ['safety', 'labor'], 'legislative-action', 'bill'),
                         'categories': ['ai-comprehensive', 'ai-workers']},
    'it-2026-dl-21-data-center': {'sponsors': GOV,
                                  'coding': c('innovation-first', ['federal', 'state'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                  'categories': ['dc-permitting']},
    'it-2026-ddl-delega-data-center': {
        'sponsors': [{'name': 'Giulia Pastorella', 'party': 'Azione (Az)', 'bloc': 'centre', 'role': 'sponsor', 'linkedCandidateId': None},
                     {'name': 'Giulio Centemero', 'party': 'Lega', 'bloc': 'far-right', 'role': 'sponsor', 'linkedCandidateId': None},
                     {'name': 'Vincenzo Amich', 'party': 'Fratelli d\'Italia (FdI)', 'bloc': 'right', 'role': 'sponsor', 'linkedCandidateId': None},
                     {'name': 'Anna Ascani', 'party': 'Partito Democratico (PD)', 'bloc': 'left', 'role': 'sponsor', 'linkedCandidateId': None},
                     {'name': 'Antonino Iaria', 'party': 'Movimento 5 Stelle (M5S)', 'bloc': 'left', 'role': 'sponsor', 'linkedCandidateId': None}],
        'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers', 'innovation-competitiveness'], 'legislative-action', 'bill'),
        'categories': ['dc-permitting', 'dc-local-control']},
    'it-2026-lombardia-lr-11': {
        'sponsors': [{'name': 'Lombardy regional government (President Attilio Fontana)', 'party': 'Centre-right majority', 'bloc': 'right', 'role': 'sponsor', 'linkedCandidateId': None}],
        'coding': c('balanced', ['state'], ['bans'], ['energy-data-centers'], 'legislative-action', 'bill'),
        'categories': ['dc-water-environment', 'dc-local-control']},
    'it-2024-pd-ddl-autorita-ia': {
        'sponsors': [{'name': 'Lorenzo Basso', 'party': 'Partito Democratico (PD)', 'bloc': 'left', 'role': 'sponsor', 'linkedCandidateId': None}],
        'billNumber': 'Senate bill (number not found)',
        'coding': c('precautionary', ['federal'], [], ['safety', 'privacy'], 'legislative-action', 'bill'),
        'categories': ['ai-comprehensive', 'ai-privacy-surveillance']},
    'it-2024-cdp-ai-fund': {'skip': True},   # the same announcement as Meloni's record s0
}
