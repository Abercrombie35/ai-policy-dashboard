# Decisions for batch 13, claim by claim: voter-priority polls (vp-) and Gallup/Pew findings (po-).
#
# For a poll, the pollster's own release, topline or report is the primary source (ChatGPT labelled these "other"),
# so a poll verified there with a verbatim quote and dated fieldwork or publication is High.

DECISIONS = {
    'vp-mi-the-glengariff-group-inc-issue-1': {
        'result': 'not-confirmed', 'confidence': 'low',
        'note': ('Not confirmed: the WDIV/Detroit News page is paywalled and no pollster topline was opened, so the figures, which question they '
                 'belong to, and the field dates, sample and margin of error are unchecked.'),
    },
    'vp-mi-the-glengariff-group-inc-ai-qu-1': {
        'result': 'not-confirmed', 'confidence': 'low',
        'note': ('Not confirmed: the commissioning outlet\'s page is paywalled and no readable pollster topline was opened, so the four figures '
                 'and the exact construction and moratorium questions are unchecked.'),
    },
    'vp-tx-university-of-texas-texa-issue-1': {
        'result': 'partly-confirmed', 'confidence': 'low',
        'note': ('Partly confirmed: the Texas Politics Project\'s page confirms the October 2026 open-ended question ("What one issue is the most '
                 'important to your vote in the 2026 Election?"), but its chart text did not expose the percentages, and the field dates, '
                 'sample and error for this wave were not checked.'),
    },
    'vp-tx-university-of-houston-ho-ai-qu-1': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in the Hobby School\'s report: fielded Oct. 10-14, 2026 among 2,000 likely voters (margin of error 2.19 points); 79% '
                 'support and 21% oppose limiting data centers, and 69% are extremely or very concerned about electricity prices (separate '
                 'questions). The report is now the source.'),
        'apply': set_fields(source={'title': 'University of Houston Hobby School: Texas Votes 2026, data centers and artificial intelligence (October 2026)',
                                    'url': 'https://www.uh.edu/hobby/texas2026/centers.pdf'}),
    },
    'vp-tx-university-of-texas-texa-ai-qu-2': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in the Texas Politics Project\'s Aug. 25, 2026 release: 57% oppose and 30% support a data center in their community, '
                 '14% have no opinion (Aug. 5-13, 1,200 registered voters). Added the margin of error: 2.83 points, or 3.58 accounting for '
                 'weighting.'),
        'apply': set_fields(
            marginOfError=2.83, publishedDate='2026-08-25',
            figures=[{'label': 'Oppose data center in community', 'pct': 57}, {'label': 'Support data center in community', 'pct': 30},
                     {'label': 'No opinion', 'pct': 14}],
            source={'title': 'UT/Texas Politics Project: Poll finds Talarico leading Paxton, Abbott leading Hinojosa, continued resistance to data centers (Aug. 25, 2026)',
                    'url': 'https://texaspolitics.utexas.edu/blog/new-ut-texas-politics-project-poll-finds-talarico-leading-paxton-abbott-leading-hinojosa-continued-resistance-to-data-centers-2'}),
    },
    'vp-ct-quinnipiac-university-po-issue-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Quinnipiac\'s Oct. 14, 2026 release: cost of living 24%, the economy 21%, taxes 13% (1,225 likely voters, Oct. 8-12). '
                 'Added the margin of error (3.8 points with the design effect) and that respondents chose from a list of nine issues.'),
        'apply': set_fields(
            marginOfError=3.8, publishedDate='2026-10-14',
            question='Which issue is most important to your vote for governor? (chosen from a list of nine issues; reported wording)',
            source={'title': 'Quinnipiac University Poll: CT governor\'s race, Lamont 58%, Fazio 38% in the final stretch (Oct. 14, 2026)',
                    'url': 'https://poll.qu.edu/poll-release?releaseid=3971'}),
    },
    'vp-ct-emerson-college-polling--ai-qu-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Emerson\'s release: voters oppose data centers in their communities 59% to 27%, 15% neutral (800 likely voters, '
                 'Oct. 10-12; shares are rounded). Added the 3.5-point credibility interval.'),
        'apply': set_fields(marginOfError=3.5,
                            source={'title': 'Emerson College Polling: Connecticut 2026 poll, Ned Lamont holds 13-point lead over Ryan Fazio (October 2026)',
                                    'url': 'https://emersoncollegepolling.com/connecticut-2026-poll-ned-lamont-holds-13-point-lead-over-ryan-fazio/'}),
    },
    'vp-ca-emerson-college-polling-issue-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Emerson\'s release: the economy 45%, housing affordability 17%, health care 10%, immigration 10% (1,000 likely voters; '
                 '3.1-point credibility interval). Added the field dates, Oct. 17-19, 2026.'),
        'apply': set_fields(fieldStart='2026-10-17', fieldEnd='2026-10-19',
                            source={'title': 'Emerson College Polling: California 2026 poll, Xavier Becerra holds 27-point lead over Steve Hilton (October 2026)',
                                    'url': 'https://emersoncollegepolling.com/california-2026-poll-xavier-becerra-holds-27-point-lead-over-steve-hilton/'}),
    },
    'vp-ca-public-policy-institute--ai-qu-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in PPIC\'s July 2026 survey report: 73% of adults (44% strongly, 29% somewhat) and 77% of likely voters (50% strongly, 27% '
                 'somewhat) oppose a local AI data center (June 29-July 6). Added the margins of error: 3.1 points for adults, 3.8 for likely voters.'),
        'apply': set_fields(marginOfError=3.1,
                            source={'title': 'PPIC Statewide Survey: Californians and the Environment (July 2026)',
                                    'url': 'https://www.ppic.org/publication/ppic-statewide-survey-californians-and-the-environment-july-2026/'}),
    },
    'vp-ca-carnegie-endowment-for-i-ai-qu-2': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in Carnegie\'s 2026 California AI Survey: candidates\' AI positions are at least "somewhat important" to 52% and "very '
                 'important" to 18% (YouGov, April 21-May 11, 1,500 California adults). The report is now the source.'),
        'apply': set_fields(source={'title': 'Carnegie Endowment for International Peace: 2026 Carnegie California AI Survey (September 2026)',
                                    'url': 'https://carnegieendowment.org/research/2026/09/2026-carnegie-california-ai-survey'}),
    },
    'vp-fr-elabe-issue-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Elabe\'s topline (published April 18, 2026): purchasing power 44%, security 31%, health 30%. Corrected the details: '
                 'fielded online April 14-15, 2026 among 1,000 adults in metropolitan France, who chose up to three of sixteen priorities they would '
                 'address if they were president.'),
        'apply': set_fields(
            fieldStart='2026-04-14', fieldEnd='2026-04-15', sampleSize=1000, publishedDate='2026-04-18', population='adults in metropolitan France',
            question='Priorities respondents would address first if they were president (up to three of sixteen items; reported wording) [« Les Français et le/la président(e) idéal(e) »]',
            source={'title': 'Elabe for La Tribune Dimanche: Les Français et le/la président(e) de la République idéal(e) (April 18, 2026)',
                    'url': 'https://elabe.fr/fichier-pdf/13003-20260418_elabe_la-tribune-dimanche_les-francais-et-lela-presidente-ideale/'}),
    },
    'vp-fr-elabe-ai-qu-1': {
        'result': 'partly-confirmed', 'confidence': 'low',
        'note': ('Partly confirmed: Elabe\'s report confirms the survey (June 1-2, 2026; 1,503 adults in metropolitan France, online quota sample), '
                 'but the four percentages and their wording could not be read from the PDF\'s charts.'),
    },
    'vp-fr-odoxa-ai-qu-2': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Odoxa\'s economic barometer (March 5, 2026): "59% la perçoivent comme une menace" (59% see AI as a threat). Added the '
                 'sample: 1,005 French adults, online, Feb. 18-19.'),
        'apply': set_fields(sampleSize=1005, publishedDate='2026-03-05',
                            source={'title': 'Odoxa: Baromètre de l\'économie, mars 2026', 'url': 'https://www.agipi.com/wp-content/uploads/2026/03/Odoxa-Barometre-de-leconomie-Mars-2026.pdf'}),
    },
    'po-pew-1': {
        'result': 'confirmed', 'confidence': 'high',
        'note': 'Confirmed in Pew\'s table: 52% more concerned than excited overall, 49% of Republicans and 56% of Democrats (June 22-28, 2026; 3,488 adults).',
    },
    'po-pew-2': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in Pew\'s chart: 67% overall, 61% of Republicans and 74% of Democrats have little or no confidence in the U.S. government '
                 'to regulate AI effectively (Feb. 17-23, 2026).'),
    },
    'po-pew-3': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in the same Pew chart: 59% overall, 53% of Republicans and 65% of Democrats have little or no confidence in U.S. companies '
                 'to develop and use AI responsibly (Feb. 17-23, 2026).'),
    },
    'po-gallup-4': {
        'result': 'partly-confirmed', 'confidence': 'low',
        'note': ('Partly confirmed: Gallup\'s release (published May 13, 2026, corrected from May 12) confirms 71% oppose a local AI data center '
                 '(March 2-18 fieldwork), but the party figures (Democrats 75%, Republicans 63%, independents 74%) could not be read from its chart.'),
        'unconfirmed': ['The party figures (Democrats 75%, Republicans 63%, independents 74%).', 'The full question wording.'],
        'apply': set_fields(publishedDate='2026-05-13'),
    },
    'po-pew-5': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed in Pew\'s Nov. 6, 2025 report: 50% overall more concerned than excited, 50% of Republicans and 51% of Democrats (June 9-15, '
                 '2025; 5,023 adults). The other two answer shares, not checked, were removed from the question note.'),
        'apply': set_fields(question=('Overall, would you say the increased use of artificial intelligence in daily life makes you feel more excited than '
                                      'concerned, more concerned than excited, or equally concerned and excited? (overall: 50% more concerned)')),
    },
    'po-pew-6': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Pew\'s Nov. 6, 2025 report: 44% overall trust the U.S. to regulate AI a lot or some (47% do not), 54% of Republicans and '
                 '36% of Democrats. Added the survey: March 24-30, 2025, 3,605 adults (Pew separates it from the June survey on concern).'),
        'apply': set_fields(
            fieldStart='2025-03-24', fieldEnd='2025-03-30', sampleSize=3605,
            context='Mirror image for the EU: 54% of Democrats vs. about a third of Republicans trust the EU to regulate AI. The U.S. trust questions come from Pew\'s March 24-30, 2025 survey.'),
    },
    'po-gallup-7': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in Gallup\'s release of Sept. 16, 2025 (date added): 80% say the government should maintain rules for AI safety and data '
                 'security, 88% of Democrats and 79% of Republicans and independents. The 9% and 11% shares, not checked, were removed from the '
                 'question note; field dates were not checked.'),
        'unconfirmed': ['Field dates and full questionnaire.'],
        'apply': set_fields(
            publishedDate='2025-09-16',
            question=('Should the government prioritize maintaining rules for AI safety and data security, even if it means developing AI capabilities at '
                      'a slower rate, or prioritize developing AI capabilities as quickly as possible? (paraphrase from Gallup\'s text; 80% maintain rules)'),
            context=('Published Sept. 16, 2025; field dates and sample size were not checked. Same release: 97% say AI safety and security should be '
                     'subject to rules; 54% favor U.S. government rules for AI companies; 72% want independent experts to run safety tests.')),
    },
    'po-pew-8': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in Pew\'s April 3, 2025 report: Democrats (64%) are more likely than Republicans (55%) to worry the government will not go '
                 'far enough regulating AI. The Aug. 12-18, 2024 field dates and exact wording were not checked, so Medium.'),
        'unconfirmed': ['The Aug. 12-18, 2024 field dates.', 'The exact question wording.'],
    },
}
