# Decisions for Finland's parliamentary election of April 18, 2027 (AIPD-405), applied by tools/import_international.py
# to documents/research/finland-results.json and finland-positions.json.
# Coding follows documents/coding-review/coding-guide.md (codebook 1.0, guide rc2). Blocs follow each party's European
# Parliament group (the Finns Party sits in ECR, so right). Records cover a party's leader, MPs, MEPs and ministries
# (the text names the speaker when it is not the leader).

RACE = {
    'id': 'fi-parliamentary-2027', 'code': 'gen', 'country': 'FI', 'electionId': 'fi-2027-parliamentary',
    'office': 'Parliament (Eduskunta)', 'cycle': 2027, 'status': 'upcoming', 'electionDate': '2027-04-18',
    'seat': {'type': 'chamber', 'note': ('All 200 seats in the Eduskunta; Prime Minister Petteri Orpo\'s four-party coalition '
                                         '(National Coalition, Finns Party, Swedish People\'s Party, Christian Democrats) governs.')},
    'nomineesSource': ("Party chairs as reported. Records cover each party's chair, MPs, MEPs and ministries. The Christian "
                       "Democrats and Movement Now are not yet tracked: no AI or data center positions were found."),
    'tracked': ['KOK', 'SDP', 'PS', 'KESK', 'VIHR', 'VAS', 'RKP'],
    'epGroups': {'KOK': 'EPP', 'SDP': 'S&D', 'PS': 'ECR', 'KESK': 'Renew', 'VIHR': 'Greens/EFA', 'VAS': 'The Left', 'RKP': 'Renew'},
}

GOV = [{'name': 'Finnish Government (Orpo cabinet)', 'party': 'KOK-PS-RKP-KD coalition', 'bloc': 'right', 'role': 'sponsor',
        'linkedCandidateId': None}]


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


DECISIONS = {
    # EVA asked how much weight the next government should give each of 34 topics.
    'p0': {'skip': True},   # only two of the 34 topics were reported; the issue charts need at least three

    # National Coalition Party (Petteri Orpo)
    's0': {'coding': c('innovation-first', ['federal'], [], ['innovation-competitiveness'], 'general-rhetoric', 'direct-quote'),
           'categories': ['ai-innovation']},
    's1': {'coding': c('balanced', ['federal'], [], ['innovation-competitiveness', 'safety'], 'concrete-proposal', 'direct-quote'),
           'categories': ['ai-innovation', 'ai-comprehensive']},
    's2': {'kind': 'action', 'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'legislative-action', 'bill'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-ratepayer']},
    # Social Democratic Party (Antti Lindtman)
    's3': {'coding': c('unclear', ['federal'], [], ['labor'], 'general-rhetoric', 'reported'),
           'categories': ['ai-workers']},
    's4': {'kind': 'position', 'coding': c('balanced', ['federal'], ['bans', 'liability'], ['deepfakes-elections'], 'concrete-proposal', 'direct-quote'),
           'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-deepfakes']},
    's5': {'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'stated-principle', 'direct-quote'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-ratepayer']},
    # Finns Party (Riikka Purra)
    's6': {'kind': 'action', 'coding': c('balanced', ['federal'], ['funding'], ['energy-data-centers'], 'legislative-action', 'bill'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-tax-incentives']},
    's7': {'coding': c('balanced', ['federal'], [], ['energy-data-centers', 'innovation-competitiveness'], 'stated-principle', 'reported'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-economy-jobs']},
    's8': {'kind': 'action', 'coding': c('balanced', ['federal'], ['funding'], ['energy-data-centers'], 'legislative-action', 'reported'),
           'categories': ['dc-tax-incentives']},
    # Centre Party (Antti Kaikkonen)
    's9': {'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'concrete-proposal', 'reported'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-permitting', 'dc-local-control']},
    's10': {'kind': 'action', 'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-local-control', 'dc-water-environment']},
    's11': {'coding': c('balanced', ['federal'], [], ['safety'], 'stated-principle', 'direct-quote'),
            'categories': ['ai-comprehensive']},
    # Green League (Sofia Virta)
    's12': {'coding': c('balanced', ['federal'], ['funding'], ['energy-data-centers', 'innovation-competitiveness'], 'stated-principle', 'direct-quote'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-tax-incentives', 'dc-economy-jobs']},
    's13': {'coding': c('precautionary', ['federal', 'international'], ['bans'], ['energy-data-centers'], 'concrete-proposal', 'direct-quote'),
            'stances': {'data-centers': 'pause'}, 'categories': ['dc-moratorium', 'dc-water-environment', 'dc-ratepayer']},
    's14': {'coding': c('precautionary', ['federal'], ['disclosure'], ['safety', 'labor', 'privacy'], 'concrete-proposal', 'direct-quote'),
            'stances': {'safety-rules': 'broad-binding', 'workers': 'active-protections'},
            'categories': ['ai-comprehensive', 'ai-workers', 'ai-consumer-protection']},
    # Left Alliance (Minja Koskela)
    's15': {'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'concrete-proposal', 'direct-quote'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-tax-incentives']},
    # Swedish People's Party (Anders Adlercreutz)
    's16': {'kind': 'action', 'coding': c('balanced', ['federal'], ['voluntary-standards'], ['child-safety', 'innovation-competitiveness'], 'legislative-action', 'bill'),
            'categories': ['ai-child-safety', 'ai-innovation']},
    's17': {'kind': 'action', 'coding': c('balanced', ['federal', 'international'], [], ['innovation-competitiveness'], 'stated-principle', 'bill'),
            'categories': ['ai-innovation']},

    # Laws and official actions
    'fi-2025-ai-act-implementation': {'sponsors': GOV,
                                      'coding': c('balanced', ['federal', 'international'], ['audits', 'liability'], ['safety'], 'legislative-action', 'bill'),
                                      'categories': ['ai-comprehensive']},
    'fi-2026-ai-act-supervision-amendment': {'sponsors': GOV,
                                             'coding': c('balanced', ['federal', 'international'], ['disclosure'], ['safety', 'national-security-china'], 'legislative-action', 'bill'),
                                             'categories': ['ai-comprehensive', 'ai-national-security']},
    'fi-2025-data-centre-electricity-tax': {'sponsors': GOV,
                                            'coding': c('balanced', ['federal'], ['funding'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                            'categories': ['dc-tax-incentives']},
    'fi-2025-data-centre-state-aid': {'sponsors': GOV, 'billNumber': 'Government plan (no bill)',
                                      'statusNote': 'Dropped in the 2027 budget talks on Sept. 1, 2026.',
                                      'coding': c('balanced', ['federal'], ['funding'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                      'categories': ['dc-tax-incentives', 'dc-water-environment']},
    'fi-2026-data-centre-register': {'sponsors': GOV,
                                     'coding': c('balanced', ['federal'], ['disclosure'], ['energy-data-centers', 'national-security-china'], 'legislative-action', 'bill'),
                                     'categories': ['dc-transparency', 'dc-security']},
    'fi-2026-ai-public-authority-advice': {'sponsors': GOV,
                                           'coding': c('innovation-first', ['federal'], ['procurement'], ['innovation-competitiveness', 'privacy'], 'legislative-action', 'bill'),
                                           'categories': ['ai-innovation']},
    'fi-2026-data-centre-new-generation-bill': {
        'sponsors': [{'name': 'Heikki Vestman', 'party': 'National Coalition Party (Kok.)', 'bloc': 'right', 'role': 'sponsor', 'linkedCandidateId': None}],
        'billNumber': "Members' bill (number not found)",
        'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'legislative-action', 'bill'),
        'categories': ['dc-ratepayer']},
    'fi-2026-tpa-41-data-centre-regulation': {
        'sponsors': [{'name': 'Mauri Kontu and other Centre Party MPs', 'party': 'Centre Party of Finland (Kesk.)', 'bloc': 'centre', 'role': 'sponsor', 'linkedCandidateId': None}],
        'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
        'categories': ['dc-local-control', 'dc-water-environment']},
}
