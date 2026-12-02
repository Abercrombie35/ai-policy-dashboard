# Decisions for Poland's parliamentary election (Sejm and Senate) of autumn 2027 (AIPD-405), applied by
# tools/import_international.py to documents/research/poland-results.json and poland-positions.json.
# Coding follows documents/coding-review/coding-guide.md (codebook 1.0, guide rc2). Blocs follow each party's European
# Parliament group (KO and PSL: EPP; PiS: ECR; Lewica: S&D; Konfederacja: Patriots and ESN, both far-right). Two tracked
# parties have no group, so the coder places them and says so in the candidate note: Braun's KKP (its leader sits as a
# non-attached MEP) far-right, and Razem (no MEPs) left. Records cover a party's leader, ministers, MPs and programme
# (the text names the speaker when it is not the leader).
#
# Not tracked: Polska 2050 (about 2% in the November 2026 poll, below the 5% threshold; its chair was removed in
# October 2026 and an acting leader leads it), so its two records (s15, s16) are left out; Rozwoj Plus (Morawiecki's
# July 2026 breakaway from PiS), for which no AI or data center position was found.
# Left out as outside the dataset's scope: the two Digital Services Act laws President Nawrocki vetoed (platform and
# illegal-content rules, not AI or data center law; the vetoes are in the race's context notes) and Czarnek's comment
# on the November veto (s3). Gawkowski's January appeal (s12) stays because it argues from AI-generated abuse images.

RACE = {
    'id': 'pl-parliamentary-2027', 'code': 'gen', 'country': 'PL', 'electionId': 'pl-2027-parliamentary',
    'office': 'Parliament (Sejm and Senate)', 'cycle': 2027, 'status': 'upcoming', 'electionDate': '2027-11-11',
    'electionDateNote': 'No date set yet; latest possible date',
    'seat': {'type': 'chamber', 'note': ('All 460 seats in the Sejm and 100 in the Senate; Prime Minister Donald Tusk\'s coalition '
                                         '(KO, PSL, Lewica and Polska 2050) governs, in cohabitation with President Karol Nawrocki '
                                         'since Aug. 6, 2025.')},
    'nomineesSource': ("Party leaders as reported; Poland has no formal prime-ministerial candidacy (PiS named Przemysław Czarnek "
                       "its candidate for prime minister in March 2026). Records cover each party's leader, ministers, MPs and "
                       "programme. Not tracked: Polska 2050 (about 2% in a November 2026 poll; its chair was removed in October "
                       "2026) and Mateusz Morawiecki's Rozwój Plus, for which no AI or data center positions were found."),
    'tracked': ['KO', 'PiS', 'KWiN', 'KKP', 'Lewica', 'PSL', 'Razem'],
    'epGroups': {'KO': 'EPP', 'PiS': 'ECR', 'KWiN': 'Patriots', 'Lewica': 'S&D', 'PSL': 'EPP'},
    'blocs': {'KKP': 'far-right', 'Razem': 'left'},
}

# A four-party coalition spans blocs, so government bills carry no bloc (their policy boxes are not tinted).
GOV_DIGITAL = [{'name': 'Council of Ministers, on a proposal from the Ministry of Digital Affairs (Deputy PM Krzysztof Gawkowski, Lewica)',
                'party': 'KO-PSL-Lewica-Polska 2050 coalition government', 'role': 'sponsor', 'linkedCandidateId': None}]
GOV_ENERGY = [{'name': 'Council of Ministers (Ministry of Energy)', 'party': 'KO-PSL-Lewica-Polska 2050 coalition government',
               'role': 'sponsor', 'linkedCandidateId': None}]


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


DECISIONS = {
    'notes': {
        'KKP': ("In opposition; Braun, the party's founder and leader, sits in the European Parliament as a non-attached member. "
                "With no European Parliament group, it is placed in the far-right bloc by the coder (see Methods)."),
        'Razem': ("Outside the governing coalition; Adrian Zandberg co-chairs the party with Aleksandra Owca. It has no MEPs, so it "
                  "is placed in the left bloc by the coder (see Methods)."),
    },

    # Polls
    'p0': {'skip': True},   # United Surveys fears for 2026: figures seen in one search summary only, not found again
    'p1': {'skip': True},   # CBOS for PAP, threats to stability: no fieldwork date, publication date or sample size

    # KO (Donald Tusk)
    's0': {'coding': c('innovation-first', ['federal', 'international'], ['funding'], ['innovation-competitiveness'], 'concrete-proposal', 'reported'),
           'categories': ['ai-sovereignty', 'ai-innovation']},
    's1': {'coding': c('balanced', ['federal'], ['procurement', 'funding'], ['innovation-competitiveness', 'national-security-china'], 'concrete-proposal', 'reported'),
           'categories': ['ai-sovereignty', 'ai-innovation']},
    's2': {'coding': c('innovation-first', ['federal'], [], ['energy-data-centers', 'innovation-competitiveness'], 'general-rhetoric', 'direct-quote'),
           'categories': ['dc-economy-jobs']},
    # PiS (Jarosław Kaczyński)
    's3': {'skip': True},   # Czarnek on the veto of the DSA content-blocking law: platform rules, not AI
    's4': {'coding': c('unclear', ['federal'], [], ['safety'], 'legislative-action', 'bill'),
           'categories': ['ai-comprehensive']},
    's5': {'coding': c('balanced', ['federal'], ['procurement'], ['innovation-competitiveness'], 'concrete-proposal', 'direct-quote'),
           'categories': ['ai-innovation']},
    # Konfederacja Wolność i Niepodległość (Sławomir Mentzen)
    's6': {'coding': c('balanced', ['federal'], [], ['safety'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-comprehensive']},
    's7': {'coding': c('innovation-first', ['federal'], [], ['labor', 'innovation-competitiveness'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-innovation', 'ai-workers']},
    's8': {'coding': c('innovation-first', ['international'], [], ['innovation-competitiveness'], 'general-rhetoric', 'reported'),
           'categories': ['ai-innovation']},
    # Konfederacja Korony Polskiej (Grzegorz Braun)
    's9': {'coding': c('innovation-first', ['federal'], [], ['safety', 'innovation-competitiveness'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-comprehensive']},
    # Lewica (Włodzimierz Czarzasty)
    's10': {'coding': c('balanced', ['federal'], [], ['energy-data-centers'], 'concrete-proposal', 'direct-quote'),
            'stances': {'data-centers': 'conditional'}, 'categories': ['dc-permitting']},
    's11': {'coding': c('innovation-first', ['federal', 'international'], ['funding', 'procurement'], ['energy-data-centers', 'innovation-competitiveness'], 'legislative-action', 'bill'),
            'stances': {'data-centers': 'accelerate'}, 'categories': ['dc-economy-jobs']},
    's12': {'coding': c('balanced', ['federal', 'international'], ['liability'], ['child-safety', 'deepfakes-elections'], 'concrete-proposal', 'reported'),
            'stances': {'harmful-content': 'supports-rules'}, 'categories': ['ai-child-safety', 'ai-deepfakes']},
    # PSL (Władysław Kosiniak-Kamysz)
    's13': {'coding': c('innovation-first', ['federal', 'international'], ['procurement'], ['national-security-china'], 'legislative-action', 'reported'),
            'categories': ['ai-national-security']},
    's14': {'coding': c('innovation-first', ['federal'], ['funding'], ['national-security-china'], 'legislative-action', 'reported'),
            'categories': ['ai-national-security']},
    # Polska 2050 (not tracked)
    's15': {'skip': True},
    's16': {'skip': True},
    # Razem (Adrian Zandberg)
    's17': {'coding': c('precautionary', ['federal'], ['bans'], ['energy-data-centers'], 'stated-principle', 'reported'),
            'categories': ['dc-moratorium', 'dc-ratepayer']},   # the halt is the organisers' demand; no stance coded for Razem
    's18': {'coding': c('balanced', ['federal'], ['funding'], ['labor'], 'stated-principle', 'reported'),
            'categories': ['ai-workers']},

    # Laws and official actions
    'pl-2026-ai-systems-act': {'sponsors': GOV_DIGITAL,
                               'coding': c('balanced', ['federal', 'international'], ['liability', 'audits'], ['safety'], 'legislative-action', 'bill'),
                               'categories': ['ai-comprehensive']},
    'pl-2026-ai-policy-2030': {'sponsors': GOV_DIGITAL, 'billNumber': 'Draft Council of Ministers resolution (no number)',
                               'coding': c('innovation-first', ['federal'], [], ['innovation-competitiveness'], 'legislative-action', 'bill'),
                               'categories': ['ai-innovation']},
    'pl-2026-state-digitalisation-strategy': {'sponsors': GOV_DIGITAL,
                                              'coding': c('innovation-first', ['federal'], [], ['innovation-competitiveness'], 'legislative-action', 'bill'),
                                              'categories': ['ai-innovation']},
    'pl-2026-ai-gigafactory-resolution': {'sponsors': GOV_DIGITAL,
                                          'coding': c('innovation-first', ['federal', 'international'], ['funding', 'procurement'], ['energy-data-centers', 'innovation-competitiveness'], 'legislative-action', 'bill'),
                                          'categories': ['dc-economy-jobs']},
    'pl-2026-dsa-implementation-veto-january': {'skip': True},    # Digital Services Act: platform law, not AI law
    'pl-2026-dsa-content-blocking-veto-november': {'skip': True},
    'pl-2026-deepfake-child-abuse-bill': {
        'sponsors': [], 'sponsorsNote': "MPs' bill; the sponsoring MPs and their party were not found.",
        'billNumber': 'Sejm print 3268 (as reported in one legal commentary)',
        'coding': c('balanced', ['federal'], ['liability', 'bans'], ['child-safety', 'deepfakes-elections'], 'legislative-action', 'bill'),
        'categories': ['ai-child-safety', 'ai-deepfakes']},
    'pl-2026-grid-connection-act': {'sponsors': GOV_ENERGY,
                                    'coding': c('balanced', ['federal'], ['licensing', 'disclosure'], ['energy-data-centers'], 'legislative-action', 'bill'),
                                    'categories': ['dc-ratepayer']},
}
