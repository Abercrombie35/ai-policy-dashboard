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
    'cr-fr-melenchon-2': {
        'text': ('His movement\'s parliamentary groups (June 1, 2026) proposed "a large public hub for digital technology and AI" '
                 'and called data centers, computing and cloud sovereignty infrastructure "as important as" energy, transport '
                 'and telecoms; his own 2027 programme proposes a public cloud of interconnected public data centers.'),
        'why': 'the French says "aussi importantes que" (as important as), not "as strategic as".'},
}

# AIPD-403: coding of the records in documents/research/france-ai-act-positions.json (filled in once gathered).
DECISIONS = {}


def c(orient, level, inst, areas, spec, ev):
    return {'regulatoryOrientation': orient, 'levelOfGovernment': level, 'instruments': inst, 'issueAreas': areas,
            'specificity': spec, 'evidenceType': ev}


# AIPD-403: existing records elsewhere in the EU that speak about the national law implementing the AI Act.
EXTRA_STANCES = {
    'cr-pl-gen-braun-1': ('reject', 'The record says KKP opposes adopting the bill implementing the AI Act in Poland.'),
    'cr-pl-gen-mentzen-1': ('implement-as-adopted', 'The record says Konfederacja called the implementing law needed while amending it.'),
}
