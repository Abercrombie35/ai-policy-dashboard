# Decisions for Spain's Nov. 29, 2026 general election (AIPD-405), applied by tools/import_international.py to
# documents/research/spain-results.json and documents/research/spain-positions.json.
# Coding follows documents/coding-review/coding-guide.md (codebook 1.0, guide rc2). Blocs follow each party's
# European Parliament group. Records cover a party's manifesto, its leader and its spokespeople (the text names the
# speaker when it is not the leader).

RACE = {
    'id': 'es-general-2026', 'code': 'gen', 'country': 'ES', 'electionId': 'es-2026-snap',
    'office': 'Congress of Deputies', 'cycle': 2026, 'status': 'held', 'electionDate': '2026-11-29',
    'seat': {'type': 'chamber', 'note': ('Snap election called by Prime Minister Pedro Sánchez after Congress rejected his housing '
                                         'decrees: all 350 seats in the Congress of Deputies (176 for a majority) and the directly '
                                         'elected Senate.')},
    'nomineesSource': ("Each national party's candidate for Prime Minister (the head of its list), as reported. Regional parties "
                       "appear in the result only. Records cover the party's manifesto, leader and spokespeople."),
    'tracked': ['PP', 'PSOE', 'Vox', 'FA'],
    # European Parliament groups: PP (EPP), PSOE (S&D), Vox (Patriots); Frente Amplio's members sit with Greens/EFA
    # (Movimiento Sumar, Más Madrid, Comuns) and The Left (IU), both left.
    'epGroups': {'PP': 'EPP', 'PSOE': 'S&D', 'Vox': 'Patriots'},
    'blocs': {'FA': 'left'},
}

GOV = [{'name': 'Government of Spain (Council of Ministers)', 'party': 'PSOE-Sumar coalition government', 'bloc': 'left',
        'role': 'sponsor', 'linkedCandidateId': None}]
LAPSED = 'Lapsed when the Cortes were dissolved for the snap election (Royal Decree 806/2026, published Oct. 6, 2026).'


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


DECISIONS = {
    'notes': {'Vox': ('Vox president and candidate; the party rose from 33 to 52 seats. Its 29N program has no specific data '
                      'center measures, according to Demócrata and iAgua.')},
    'majorityNote': ('No party has a majority of 176. PP (132) and Vox (52) together have 184 seats, 186 with the joint UPN-PP '
                     'list in Navarre, and Feijóo is expected to seek investiture with Vox\'s backing.'),
    'resultContext': ('Votes from abroad are added in the general count from Dec. 4 and could shift close seats; the provincial '
                      'boards proclaim the elected members from Dec. 8, and the new Cortes meet on Dec. 23, 2026.'),
    # CIS asks for up to three problems (spontaneous, multiple answers), so shares add to more than 100%.
    'p0': {'questionType': 'up-to-three'},
    'certification': {'status': 'pending', 'by': 'Provincial electoral boards and the Junta Electoral Central', 'date': None,
                      'expected': 'Proclamation from Dec. 8, 2026; official results in the BOE within 40 days', 'figuresEntered': False,
                      'source': None},

    # PSOE (Pedro Sánchez)
    's0': {'coding': c('balanced', ['federal'], ['funding'], ['safety', 'innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'stances': {'safety-rules': 'broad-binding'}, 'categories': ['ai-comprehensive', 'ai-innovation']},
    's1': {'coding': c('balanced', ['federal'], [], ['energy-data-centers', 'innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-water-environment', 'dc-economy-jobs']},
    's2': {'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'stated-principle', 'direct-quote'),
           'stances': {'data-centers': 'conditional'}, 'categories': ['dc-ratepayer', 'dc-water-environment']},
    's3': {'coding': c('precautionary', ['federal'], [], ['safety'], 'stated-principle', 'direct-quote'),
           'stances': {'safety-rules': 'broad-binding'}, 'categories': ['ai-comprehensive']},
    's4': {'coding': c('balanced', ['federal', 'international'], ['bans'], ['child-safety'], 'stated-principle', 'direct-quote'),
           'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-child-safety']},
    's5': {'coding': c('balanced', ['federal'], [], ['deepfakes-elections'], 'general-rhetoric', 'reported'),
           'categories': ['ai-deepfakes']},
    's6': {'skip': True},   # motion vote: single report, and an official record suggests it may have been rejected
    # PP (Alberto Núñez Feijóo)
    's7': {'coding': c('innovation-first', ['federal'], ['licensing'], ['energy-data-centers', 'innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-permitting', 'dc-ratepayer']},
    's8': {'coding': c('innovation-first', ['federal', 'state'], ['licensing'], ['energy-data-centers', 'innovation-competitiveness'], 'stated-principle', 'reported'),
           'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-permitting', 'dc-economy-jobs']},
    's9': {'coding': c('innovation-first', ['federal'], ['funding'], ['innovation-competitiveness', 'labor', 'national-security-china'], 'concrete-proposal', 'reported'),
           'stances': {'workers': 'retraining-led'}, 'categories': ['ai-innovation', 'ai-workers', 'ai-national-security']},
    's10': {'coding': c('unclear', ['federal'], [], ['deepfakes-elections'], 'general-rhetoric', 'reported'),
            'categories': ['ai-deepfakes']},
    's11': {'skip': True},  # see s6
    # Vox (Santiago Abascal)
    's12': {'skip': True},  # an absence of measures, recorded in the party's note instead
    's13': {'coding': c('innovation-first', ['federal'], [], ['innovation-competitiveness'], 'stated-principle', 'reported'),
            'categories': ['ai-innovation']},
    's14': {'skip': True},  # see s6
    # Frente Amplio (Ada Colau)
    's15': {'coding': c('precautionary', ['federal', 'international'], [], ['energy-data-centers'], 'concrete-proposal', 'reported'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-security']},
    's16': {'coding': c('balanced', ['federal'], ['bans'], ['energy-data-centers'], 'concrete-proposal', 'reported'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-water-environment']},
    's17': {'coding': c('precautionary', ['federal'], [], ['safety', 'labor'], 'stated-principle', 'reported'),
            'stances': {'safety-rules': 'pause-or-public-control', 'workers': 'active-protections'}, 'categories': ['ai-comprehensive', 'ai-workers']},
    's18': {'coding': c('balanced', ['federal'], ['voluntary-standards'], ['deepfakes-elections'], 'concrete-proposal', 'reported'),
            'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-deepfakes']},
    's19': {'kind': 'action', 'coding': c('balanced', ['federal', 'international'], ['disclosure'], ['energy-data-centers'], 'legislative-action', 'reported'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-water-environment', 'dc-transparency']},
    # Podemos ran separately and won no seats; its only record was a regional (Aragón) position.
    's20': {'skip': True},

    # Laws and official actions of the outgoing PSOE-Sumar government
    'es-2024-ai-strategy': {'sponsors': GOV, 'billNumber': 'Government strategy',
                            'coding': c('innovation-first', ['federal'], ['funding'], ['innovation-competitiveness'], 'legislative-action', 'bill'),
                            'categories': ['ai-innovation']},
    'es-2025-alia-models': {'sponsors': GOV, 'billNumber': 'Government programme',
                            'coding': c('innovation-first', ['federal'], ['funding'], ['innovation-competitiveness'], 'legislative-action', 'bill'),
                            'categories': ['ai-innovation', 'ai-sovereignty']},
    'es-2025-ai-law': {'sponsors': GOV, 'billNumber': 'Government bill (proyecto de ley orgánica)', 'statusNote': LAPSED,
                       'coding': c('precautionary', ['federal', 'international'], ['disclosure', 'bans', 'liability'], ['safety', 'deepfakes-elections'], 'legislative-action', 'bill'),
                       'categories': ['ai-comprehensive', 'ai-deepfakes']},
    'es-2026-honor-deepfakes-law': {'sponsors': GOV, 'billNumber': 'Government bill (proyecto de ley orgánica)', 'statusNote': LAPSED,
                                    'coding': c('balanced', ['federal'], ['bans', 'liability'], ['deepfakes-elections', 'privacy'], 'legislative-action', 'bill'),
                                    'categories': ['ai-deepfakes', 'ai-privacy-surveillance']},
    'es-2025-minors-digital-law': {'sponsors': GOV, 'billNumber': 'Government bill (proyecto de ley orgánica)', 'statusNote': LAPSED,
                                   'coding': c('balanced', ['federal'], ['bans'], ['child-safety'], 'legislative-action', 'bill'),
                                   'categories': ['ai-child-safety']},
    'es-2026-rdl-7-grid-access': {'sponsors': GOV,
                                  'coding': c('balanced', ['federal'], ['licensing'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                  'categories': ['dc-ratepayer', 'dc-permitting']},
    'es-2026-data-center-royal-decree': {'sponsors': GOV, 'billNumber': 'Draft royal decree',
                                         'coding': c('balanced', ['federal'], ['licensing', 'disclosure'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                         'categories': ['dc-water-environment', 'dc-transparency', 'dc-ratepayer']},
    'es-2026-ai-gigafactory': {'sponsors': GOV, 'billNumber': 'Council of Ministers agreement',
                               'coding': c('innovation-first', ['federal', 'international'], ['funding'], ['energy-data-centers', 'innovation-competitiveness'], 'legislative-action', 'bill'),
                               'categories': ['dc-economy-jobs']},
    'es-2026-ai-business-funds': {'sponsors': GOV, 'billNumber': 'Council of Ministers agreement',
                                  'coding': c('innovation-first', ['federal'], ['funding'], ['innovation-competitiveness'], 'legislative-action', 'bill'),
                                  'categories': ['ai-innovation']},
    'es-2026-ia360-plan': {'sponsors': GOV, 'billNumber': 'Government plan',
                           'coding': c('balanced', ['federal'], ['funding'], ['innovation-competitiveness', 'safety', 'child-safety'], 'legislative-action', 'bill'),
                           'categories': ['ai-innovation', 'ai-comprehensive', 'ai-child-safety']},
}
