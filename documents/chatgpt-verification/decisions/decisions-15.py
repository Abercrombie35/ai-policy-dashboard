# Decisions for batch 15, claim by claim (candidate records: Alaska and Florida).
#
# Rules used here, as in earlier batches:
# - When an official record confirms a claim and only a date is unconfirmed, it is confirmed at Medium.
# - When a news report confirms a candidate's quoted words and only the original broadcast or recording was not
#   opened, it is confirmed at Medium (news-based).
# - When part of a claim is not supported, the text is cut back to what the source confirms ("corrected"), at Medium
#   or High depending on the source.
# - Votes inferred from a tally are restated as recorded by name once the official roll call confirms them.
# Claims not listed here follow the import tool's default rules.

ROLL_363 = {'title': 'U.S. Senate: Roll Call Vote 363, 119th Congress, 1st Session (July 1, 2025)',
            'url': 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1191/vote_119_1_00363.htm'}


def set_evidence(kind):
    def f(rec, h):
        rec['coding']['evidenceType'] = kind
    return f


DECISIONS = {
    'cr-ak-sen-sullivan-1': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on Sullivan\'s Senate release: he joined Sen. Cornyn and 11 other senators in introducing the outbound-investment '
                 'bill covering Chinese technologies. The Mar. 13 introduction date was not confirmed on the opened page, so Medium.'),
    },
    'cr-ak-sen-sullivan-2': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in the official hearing transcript (Senate Commerce Committee, May 8, 2025): Sullivan said American investment '
                 'could "help make their military more lethal". Now cited to the transcript.'),
        'apply': chain(set_fields(source={'title': 'GovInfo: Winning the AI Race, Senate Commerce Committee hearing transcript (May 8, 2025)',
                                          'url': 'https://www.govinfo.gov/content/pkg/CHRG-119shrg61426/pdf/CHRG-119shrg61426.pdf'}),
                       set_evidence('direct-quote')),
    },
    'cr-ak-sen-sullivan-3': {
        'result': 'confirmed', 'confidence': 'high',
        'note': 'Confirmed by name on the official roll call (vote 363, July 1, 2025: "Sullivan (R-AK), Yea"); no longer inferred from the tally.',
        'apply': set_fields(
            text=('Sullivan voted for Sen. Marsha Blackburn\'s amendment removing a 10-year moratorium on state AI regulation from the '
                  'reconciliation bill (roll call vote 363, July 1, 2025). It passed 99-1; Sen. Thom Tillis cast the only no vote.'),
            source=ROLL_363),
    },
    'cr-ak-sen-sullivan-4': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Cut back to what Sullivan\'s own release of the speech confirms: he touted "new federal data centers on Air Force bases in '
                 'Alaska for AI computing", which would raise natural-gas demand. The Feb. 18 date and the separate Newsweek account '
                 '(joint installations, Gov. Dunleavy) were not confirmed, so Medium.'),
        'apply': set_fields(
            text=('In his annual address to the Alaska Legislature, Sullivan touted new federal data centers on Air Force bases in Alaska for '
                  'AI computing, which would increase demand for Alaska\'s natural gas.'),
            dateNote='Annual address to the Alaska Legislature, 2026 (exact date not confirmed)',
            source={'title': 'Sen. Sullivan: Sullivan touts Alaska comeback, historic opportunities, in annual address to Legislature',
                    'url': 'https://www.sullivan.senate.gov/newsroom/press-releases/sullivan-touts-alaska-comeback-historic-opportunities-in-annual-address-to-legislature/'}),
    },
    'cr-fl-gov-donalds-1': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in The Floridian\'s report quoting Donalds (Feb. 17, 2026): parents and Florida should lead on AI, with children\'s '
                 'safety first. The original broadcast was not opened, so Medium.'),
    },
    'cr-fl-gov-donalds-3': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Cut back to what FOX 13 reports: Donalds called for an AI bill of rights like Gov. DeSantis\'s proposal to protect children '
                 'and families. The "common-sense guardrails Florida can lead on" wording and the exact September date were not confirmed.'),
        'apply': set_fields(
            text=('During the general-election campaign, Donalds called for an AI bill of rights similar to the proposal Gov. Ron DeSantis '
                  'introduced earlier in the year to protect children and families.')),
    },
    'cr-fl-gov-donalds-4': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in the introduced text of H.R. 9777 (July 20, 2026): covered data centers must draw power and water from sources '
                 '"separate from, and not deriving water from, the public water system", and on Rep. Donalds\'s release.'),
        'extra_sources': [{'title': 'Rep. Donalds: release on the Protecting Ratepayers Act',
                           'url': 'https://donalds.house.gov/news/documentsingle.aspx?DocumentID=2635'}],
        'apply': set_fields(source={'title': 'GovInfo: H.R. 9777, Protecting Ratepayers Act (introduced text)',
                                    'url': 'https://www.govinfo.gov/content/pkg/BILLS-119hr9777ih/pdf/BILLS-119hr9777ih.pdf'}),
    },
    'cr-fl-gov-jolly-1': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected from his campaign page: Jolly favors a moratorium on data center construction, citing environmental, labor, '
                 'privacy and safety concerns. The "one-year" pause on that page refers to Lakeland\'s separate local proposal, not his '
                 'pledge. The page is undated, so Medium.'),
        'apply': set_fields(
            text=('Jolly said he favors a moratorium on data center construction, citing a lack of environmental and labor protections and '
                  'privacy and safety concerns.')),
    },
    'cr-fl-gov-jolly-3': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in The Floridian\'s report quoting Jolly ("we need to pump the brakes"), crediting Gov. DeSantis and citing the risk '
                 'of AI inducing young people to self-harm. The exact date and original recording were not checked, so Medium.'),
    },
    'cr-fl-sen-moody-2': {
        'result': 'confirmed', 'confidence': 'high',
        'note': 'Confirmed by name on the official roll call (vote 363, July 1, 2025: "Moody (R-FL), Yea"); no longer inferred from the tally.',
        'apply': set_fields(
            text=('Moody voted to strip a proposed 10-year moratorium on state AI laws from the budget reconciliation bill (roll call vote 363, '
                  'July 1, 2025). The amendment passed 99-1; Sen. Thom Tillis was the only senator voting no.'),
            source=ROLL_363),
    },
}
