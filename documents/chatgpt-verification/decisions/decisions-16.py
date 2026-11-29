# Decisions for batch 16, claim by claim (candidate records: Florida, Iowa, Kansas, Maine).
# Same rules as decisions-15.py. Claims not listed here follow the import tool's default rules.

ROLL_363 = {'title': 'U.S. Senate: Roll Call Vote 363, 119th Congress, 1st Session (July 1, 2025)',
            'url': 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1191/vote_119_1_00363.htm'}
ROLL_254 = {'title': 'U.S. Senate: Roll Call Vote 254, 119th Congress, 2nd Session (Sept. 30, 2026)',
            'url': 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1192/vote_119_2_00254.htm'}
KSHB = {'title': 'KSHB: Voter guide, Kansas candidates\' stances on data center development',
        'url': 'https://www.kshb.com/news/local-news/kansas/johnson-county/voters-guide-kansas-political-candidates-stances-on-data-center-development'}


def set_evidence(kind):
    def f(rec, h):
        rec['coding']['evidenceType'] = kind
    return f


DECISIONS = {
    'cr-fl-sen-moody-3': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Cut back to what is confirmed: her Senate release (Sept. 25, 2026: "Floridians should not be left to foot the bill") and her '
                 'remarks to Inside Climate News on decisions by communities and states. Her remarks on environmental protections were not '
                 'found, so they are removed. Part rests on a news report, so Medium.'),
        'extra_sources': [{'title': 'WUSF (Inside Climate News): Data centers, power bills, hurricanes in Florida\'s Senate race (Nov. 1, 2026)',
                           'url': 'https://www.wusf.org/politics-issues/2026-11-01/data-centers-power-bills-hurricanes-whats-at-stake-for-the-environment-in-floridas-senate-race'}],
        'apply': set_fields(
            text=('Moody has said Floridians "should not be left to foot the bill" for data centers\' energy costs, cosponsoring a ratepayer '
                  'protection bill, and that decisions about data centers belong to communities and states.'),
            source={'title': 'Sen. Moody: Senator Moody cosponsors legislation to protect ratepayers from energy-consuming data centers (Sept. 25, 2026)',
                    'url': 'https://www.moody.senate.gov/press-releases/senator-moody-cosponsors-legislation-to-protect-ratepayers-from-energy-consuming-data-centers/'}),
    },
    'cr-fl-sen-nixon-1': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Cut back to what the Inside Climate News report confirms: Nixon\'s call for a moratorium on new data centers until federal '
                 'safeguards exist ("There needs to be a moratorium"). Her proposal that communities share in the economic benefits was not '
                 'confirmed (her platform page did not open), so it is removed. News-based, so Medium.'),
        'apply': set_fields(
            text=('Nixon called for a moratorium on new data centers until more research is done and federal safeguards exist, telling '
                  'Inside Climate News "There needs to be a moratorium" and "You cannot build any more data centers."')),
    },
    'cr-ks-sen-hamilton-1': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected attribution: in the KSHB voter guide Hamilton said "the heart of the data center debate is who decides, and that '
                 'ought to be the local community"; the sentence against a statewide siting or permitting policy was Scott Schwab\'s answer, '
                 'not his, and is removed. News-based (the outlet printing his answer), so Medium.'),
        'apply': set_fields(
            text=('Hamilton said local communities should decide on data centers: "the heart of the data center debate is who decides, and that '
                  'ought to be the local community."'),
            source=KSHB),
    },
    'cr-ks-sen-marshall-3': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in KCUR\'s report (Oct. 16, 2026): Marshall said Kansans are "on fire" over data centers and backed keeping the U.S. '
                 'ahead of China on AI with guardrails on the facilities; KCUR ties the remarks to earlier appearances, whose recordings were '
                 'not opened, so Medium.'),
    },
    'cr-ks-sen-marshall-4': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed on Marshall\'s Senate release, dated July 30, 2026 (not July 29): with Sen. Blunt Rochester he introduced the '
                 'RESULTS Act so states can "respond to potential education and workforce shifts caused by AI and other emerging '
                 'technologies". Date corrected to the release.'),
        'apply': set_fields(publishedDate='2026-07-30'),
    },
    'cr-ks-sen-marshall-5': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed by name on the official roll call (vote 254, Sept. 30, 2026: "Marshall (R-KS), Yea"); cloture on the motion to '
                 'proceed failed 57-43. No longer inferred from the tally.'),
        'apply': set_fields(
            text=('Marshall voted for cloture on the motion to proceed to the House-passed Ratepayer Protection Act (H.R. 9340), which would '
                  'have state utility regulators consider standards making data centers and other large users pay for grid upgrades. The '
                  'motion failed 57-43 (roll call vote 254, Sept. 30, 2026).'),
            source=ROLL_254),
    },
    'cr-ks-sen-marshall-6': {
        'result': 'confirmed', 'confidence': 'high',
        'note': 'Confirmed by name on the official roll call (vote 363, July 1, 2025: "Marshall (R-KS), Yea").',
        'apply': set_fields(source=ROLL_363),
    },
    'cr-me-sen-collins-1': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected: the official roll call confirms Collins voted for the amendment (vote 363, July 1, 2025: "Collins (R-ME), Yea"; '
                 'passed 99-1), but her formal cosponsorship was not confirmed on a sponsorship record; Route Fifty names her among its '
                 'proponents. That part is news-based, so Medium.'),
        'extra_sources': [{"title": "Route Fifty: Senate overwhelmingly passes amendment removing state AI moratorium (July 2025)", "url": "https://www.route-fifty.com/artificial-intelligence/2025/07/senate-overwhelmingly-passes-amendment-removing-state-ai-moratorium/406469"}],
        'apply': chain(set_fields(
            text=('Collins voted for the amendment that removed a 10-year moratorium on state AI laws from the budget reconciliation bill '
                  '(roll call vote 363, July 1, 2025; passed 99-1). Route Fifty reported her among the amendment\'s proponents, with Sens. '
                  'Marsha Blackburn, Maria Cantwell and Ed Markey.'),
            source=ROLL_363), set_evidence('voting-record')),
    },
    'cr-me-sen-collins-2': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected from the official roll call (vote 254, Sept. 30, 2026: "Collins (R-ME), Yea"): her vote was for cloture on the '
                 'motion to proceed to the Ratepayer Protection Act, which failed 57-43, not a vote on passage. Her cosponsorship of the '
                 'Senate companion rests on a news report and was not confirmed, so Medium.'),
        'apply': set_fields(
            text=('Collins voted for cloture on the motion to proceed to the Ratepayer Protection Act (H.R. 9340), which would have state '
                  'utility regulators consider standards making data centers pay for grid upgrades; the motion failed 57-43 (roll call vote '
                  '254, Sept. 30, 2026). The American Prospect reported she also cosponsored the Senate companion bill.'),
            source=ROLL_254),
    },
    'cr-me-sen-collins-4': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Cut back to what the Bangor Daily News report (Sept. 16, 2026) confirms: her focus on "maintaining America\'s leadership in AI '
                 'innovation" against China and her bipartisan work on AI scams and deceptive AI in elections. The campaign\'s statement that '
                 'it had not used AI was not confirmed and is removed. News-based, so Medium.'),
        'apply': set_fields(
            text=('Collins backs "maintaining America\'s leadership in AI innovation" against China and points to bipartisan work on AI scams '
                  'and deceptive AI in elections.')),
    },
    'cr-me-sen-collins-5': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Corrected from Collins\'s Senate release (Apr. 16, 2025): the introduction it documents is dated April 16, 2025, not September '
                 '2023, and the introducing group also included Sen. Michael Bennet.'),
        'apply': set_fields(
            text=('Collins joined Sens. Amy Klobuchar, Josh Hawley, Chris Coons and Michael Bennet in introducing the Protect Elections from '
                  'Deceptive AI Act (April 16, 2025), which would bar materially deceptive AI-generated depictions of federal candidates in '
                  'political ads, with exceptions for satire, parody and news.'),
            publishedDate='2025-04-16',
            source={'title': 'Sen. Collins: Senator Collins, bipartisan group introduce bill to ban deceptive AI-generated content in elections (Apr. 16, 2025)',
                    'url': 'https://www.collins.senate.gov/newsroom/senator-collins-bipartisan-group-introduce-bill-to-ban-deceptive-ai-generated-content-in-elections'}),
    },
}
