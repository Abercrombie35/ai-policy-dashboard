# Decisions for documents/research/import-france-402-403.py (AIPD-402 and AIPD-403), Dec. 2, 2026.

# AIPD-402: original French words, from documents/research/france-originals.json (search results; the pages could not
# be opened). The English text is corrected only where the French shows it was wrong; claims already confirmed against
# the primary source by a ChatGPT relay (e.g. Philippe's computing-capacity pledge, seen on the archived campaign page)
# are kept even when search snippets did not show their French wording.
ORIGINAL_DECISIONS = {
    'cr-fr-bardella-1': {
        'text': 'Called AI "already a major issue of national sovereignty", in a post on X reported by AFP.',
        'translationNote': ('English quotation marks translate «déjà un sujet de souveraineté nationale majeur»; translation by the '
                            'project. Wording as quoted from his post on X; the AFP text itself could not be opened.'),
        'why': 'the French says AI is "already" (déjà) such an issue, and the words come from his post on X.'},
    'cr-fr-attal-1': {
        'text': ('Wants France to master "the entire AI chain", as nuclear deterrence once required mastery of the whole '
                 'technology chain, adds AI skills to the fundamental knowledge taught in school, and lists AI among his four '
                 '"chantiers capitaux" (key projects) alongside schools, wages and borders.'),
        'translationNote': ('"The entire AI chain" translates «toute la chaîne de l\'IA»; «chantiers capitaux» is the campaign\'s '
                            'own label (literally "capital undertakings"); translation by the project.'),
        'why': 'the French says "the entire AI chain", not "value chain", and the campaign calls its priorities «chantiers capitaux».'},
    'cr-fr-melenchon-1': {
        'text': ('Backs a moratorium on building data centers for foreign private companies subject to U.S. law. Asked whether '
                 'he favours a moratorium and a slowdown of AI, he said "yes, with several safeguards written into the law we '
                 'are preparing".'),
        'translationNote': ('English quotation marks translate «Oui, avec plusieurs précautions inscrites dans la loi que nous '
                            'préparons»; translation by the project.'),
        'why': 'the quotation marks around "non-sovereign" were not his words (the term is from Ruffin\'s resolution); his answer is now quoted.'},
    'cr-fr-tondelier-1': {
        'text': ('Her party\'s 2027 programme (Les Écologistes, July 2026) calls for planning data centers\' potential electricity '
                 'use nationally and by territory, to anticipate conflicts with other sectors that are electrifying, such as '
                 'industry and transport; a separate item sets maximum thresholds for building permits with regard to drinking '
                 'water and land.'),
        'translationNote': ('The English paraphrases «Planifier leur consommation électrique potentielle au niveau national et par '
                            'territoire afin d\'anticiper sur les conflits d\'usages avec les autres secteurs en cours '
                            'd\'électrification»; the item on drinking water and land was seen only in paraphrase; translation by the project.'),
        'why': ('in the French, the conflicts of use are with other sectors being electrified (industry, transport); drinking water '
                'and land come in a separate item on permit thresholds, and no French wording for "assessing the impact" was found.')},
    'cr-fr-melenchon-2': {
        'text': ('His movement\'s parliamentary groups (June 1, 2026) proposed "a large public hub for digital technology and AI" '
                 'and called data centers, computing and cloud sovereignty infrastructure "as important as" energy, transport '
                 'and telecoms; his own 2027 programme proposes a public cloud of interconnected public data centers.'),
        'why': 'the French says "aussi importantes que" (as important as), not "as strategic as".'},
}

# AIPD-403: coding of the records in documents/research/france-ai-act-positions.json (filled in once gathered).


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


DECISIONS = {
    # Marine Le Pen: the RN's European Parliament group (Patriots for Europe) on the Digital Omnibus on AI. The reason for
    # its motion to reject is not shown, so no stance is coded.
    'a0': {'kind': 'action', 'stance': None,
           'coding': c('unclear', ['international'], [], ['safety'], 'legislative-action', 'voting-record'),
           'categories': ['ai-comprehensive']},
    # Jordan Bardella's written explanation of vote on the Digital Omnibus on AI (his own words, on the Parliament's site).
    'a1': {'kind': 'action', 'dateNote': '2026 (the date of the explanation was not shown; it refers to the Grok scandal of January 2026)',
           'sortDate': '2026-03', 'stances': {'harmful-content': 'supports-rules'},
           'coding': c('balanced', ['international'], ['bans'], ['safety', 'deepfakes-elections', 'innovation-competitiveness'], 'legislative-action', 'direct-quote'),
           'categories': ['ai-comprehensive', 'ai-deepfakes']},
    # Bardella's vote for the AI Act in March 2024. The only "confirmation" is the same outlet's German edition, so it is
    # not counted as an independent report (Low until checked).
    'a2': {'kind': 'action', 'confirmedBy': [],
           'coding': c('precautionary', ['international'], ['audits', 'liability'], ['safety'], 'legislative-action', 'voting-record'),
           'categories': ['ai-comprehensive']},
    # Gabriel Attal: the French Renew delegation's abstention is not broken down by party; too weak a link to Attal.
    'a3': {'skip': True},
    # Édouard Philippe: a Horizons MP's question on a European "third way" of smart AI regulation (no AI Act stance).
    'a4': {'stance': None,
           'coding': c('balanced', ['international'], [], ['safety', 'innovation-competitiveness'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-comprehensive']},
    # Jean-Luc Mélenchon: LFI's bill no. 3149. The text reports ActuIA's account, so ActuIA is the cited source; the
    # Assemblée page (no verbatim passage visible) and Studeria confirm the bill.
    'a5': {'kind': 'action', 'language': 'en',
           'source': {'title': 'ActuIA: French MPs propose prior authorisation for AI models and 7% fines (Sept. 2026)',
                      'url': 'https://www.actuia.com/en/news/french-mps-propose-prior-authorisation-for-ai-models-and-7-fines/', 'type': 'news'},
           'confirmedBy': [{'title': 'Assemblée nationale: Proposition de loi n° 3149 (René Pilato and LFI deputies), registered 15 Sept. 2026',
                            'url': 'https://www.assemblee-nationale.fr/dyn/opendata/PIONANR5L17B3149.html'},
                           {'title': "Studeria: PPL 3149 : la France veut autoriser l'IA avant sa mise sur le marché (2026)",
                            'url': 'https://www.studeria.fr/articles-de-blog/ppl-3149-autorisation-prealable-modeles-ia-france-2026'}],
           'stances': {'safety-rules': 'broad-binding'},
           'coding': c('precautionary', ['federal', 'international'], ['licensing', 'liability'], ['safety'], 'legislative-action', 'bill'),
           'categories': ['ai-frontier-safety', 'ai-comprehensive']},
    # Marine Tondelier: Écologistes MEP David Cormand on the omnibus ("un terrible recul").
    'a6': {'coding': c('precautionary', ['international'], [], ['safety'], 'stated-principle', 'direct-quote'),
           'categories': ['ai-comprehensive']},
    # Marine Le Pen: RN deputy Aurélien Lopez-Liguori's question to the government (date inferred from the answer).
    'a7': {'dateNote': 'Early 2025 (the session date was not shown; the answer refers to the AI Action Summit of Feb. 10-11, 2025)',
           'sortDate': '2025-02',
           'coding': c('innovation-first', ['international'], [], ['innovation-competitiveness', 'privacy'], 'concrete-proposal', 'direct-quote'),
           'categories': ['ai-comprehensive', 'ai-sovereignty']},
    # Gabriel Attal: an international organisation to regulate AI (headline only; no AI Act stance).
    'a8': {'stance': None,
           'coding': c('unclear', ['international'], [], ['safety'], 'concrete-proposal', 'reported'),
           'categories': ['ai-comprehensive']},
    # Édouard Philippe: Horizons deputy Anne Le Hénanff, as France's AI minister, on delaying the high-risk obligations.
    'a9': {'coding': c('innovation-first', ['international'], [], ['safety', 'innovation-competitiveness'], 'concrete-proposal', 'direct-quote'),
           'categories': ['ai-comprehensive']},
}

# AIPD-403: existing records elsewhere in the EU that speak about the national law implementing the AI Act.
EXTRA_STANCES = {
    'cr-pl-gen-braun-1': ('reject', 'The record says KKP opposes adopting the bill implementing the AI Act in Poland.'),
    'cr-pl-gen-mentzen-1': ('implement-as-adopted', 'The record says Konfederacja called the implementing law needed while amending it.'),
}
