# Decisions for batch 17, claim by claim (candidate records: Maine and Ohio Senate races), relayed Dec. 2, 2026.
# Same rules as decisions-15.py and decisions-16.py: where ChatGPT confirmed the substance and corrected a date, source or
# wording, the record is corrected (Medium when it rests on news, High when on the official or campaign source with a
# quote and date). Claims not listed here follow the import tool's default rules.

MMS = {'title': 'Maine Morning Star: Gubernatorial candidates have competing visions for AI use in Maine (June 3, 2026)',
       'url': 'https://mainemorningstar.com/2026/06/03/gubernatorial-candidates-have-competing-visions-for-ai-use-in-maine/'}
SPECTRUM = {'title': "Spectrum News Maine: Jackson says AI, 'tech billionaires' will face scrutiny in Maine if he's elected governor (June 4, 2026)",
            'url': 'https://spectrumlocalnews.com/me/maine/politics/2026/06/04/jackson-says-ai--tech-billionaires--will-face-scrutiny-in-maine-if-he-s-elected-governor'}
LD307 = {'title': 'Maine Legislature: LD 307, status (veto sustained Apr. 29, 2026)',
         'url': 'https://legislature.maine.gov/legis/bills/display_ps.asp?LD=307&snum=132'}
PROSPECT = {'title': 'The American Prospect: Downvoting data centers in Maine (Oct. 16, 2026)',
            'url': 'https://prospect.org/2026/10/16/downvoting-data-centers-in-maine/'}
BDN = {'title': 'Bangor Daily News: How Susan Collins and other Maine politicians are responding to dire AI warnings (Sept. 16, 2026)',
       'url': 'https://www.bangordailynews.com/2026/09/16/politics/elections/maine-politicians-responding-to-ai-warnings-joam40zk0w/'}
CENTRAL_MAINE = {'title': "Central Maine: How Janet Mills' data center veto reverberated around the country (Apr. 28, 2026)",
                 'url': 'https://www.centralmaine.com/2026/04/28/how-janet-mills-data-center-veto-reverberated-around-the-country/'}
BROWN_POST = {'title': "Sherrod Brown campaign: Jon Husted is blaming you for Ohio's data centers (Aug. 10, 2026)",
              'url': 'https://sherrodbrown.substack.com/p/jon-husted-is-blaming-you-for-ohios'}
BG_IND = {'title': 'Ohio Capital Journal via BG Independent Media: Ohio U.S. Senate candidates offer contrasting visions for data centers (Aug. 10, 2026)',
          'url': 'https://bgindependentmedia.org/ohio-u-s-senate-candidates-offer-contrasting-visions-for-data-centers/'}
S5028 = {'title': 'GovInfo: S. 5028, Ratepayer Protection Act, introduced in the Senate (July 16, 2026)',
         'url': 'https://www.govinfo.gov/content/pkg/BILLS-119s5028is/html/BILLS-119s5028is.htm'}
HUSTED_BLOCKED = {'title': "Sen. Husted: Democrats block Husted's bill forcing data centers to pay their own way (Sept. 30, 2026)",
                  'url': 'https://www.husted.senate.gov/media/press-releases/democrats-block-husteds-bill-forcing-data-centers-to-pay-their-own-way/'}
ROLL_254 = {'title': 'U.S. Senate: Roll Call Vote 254, 119th Congress, 2nd Session (Sept. 30, 2026)',
            'url': 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1192/vote_119_2_00254.htm'}
SPOKANE = {'title': 'Spokane Public Radio: Trump likes data centers. Congress seems stuck. The midterms could deliver a verdict. (Sept. 20, 2026)',
           'url': 'https://www.spokanepublicradio.org/regional-news/2026-09-20/trump-likes-data-centers-congress-seems-stuck-the-midterms-could-deliver-a-verdict'}
STATENEWS = {'title': "Statehouse News Bureau: Ohio's US Senate candidates recalibrate their stances on data centers (Aug. 17, 2026)",
             'url': 'https://www.statenews.org/government-politics/2026-08-17/ohios-u-s-senate-candidates-recalibrate-their-stances-on-data-centers'}
S2714 = {'title': 'GovInfo: S. 2714, CHAT Act, introduced in the Senate (Sept. 4, 2025)',
         'url': 'https://www.govinfo.gov/content/pkg/BILLS-119s2714is/html/BILLS-119s2714is.htm'}
S5154 = {'title': 'GovInfo: S. 5154, Children Harmed by AI Technology Act 2.0, introduced in the Senate (July 28, 2026)',
         'url': 'https://www.govinfo.gov/content/pkg/BILLS-119s5154is/xhtml/BILLS-119s5154is.html'}
ROLL_363 = {'title': 'U.S. Senate: Roll Call Vote 363, 119th Congress, 1st Session (July 1, 2025)',
            'url': 'https://www.senate.gov/legislative/LIS/roll_call_votes/vote1191/vote_119_1_00363.htm'}

DECISIONS = {
    'cr-me-sen-jackson-1': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in the Maine Morning Star (June 3, 2026) and Spectrum News: the plan was released June 3, not June 4 (the date of '
                 'Spectrum\'s report), so the date is corrected. The reports say AI companies should pay for upgrades without naming grid '
                 'upgrades, so "grid" is removed. LD 307 was vetoed Apr. 24 and the veto sustained Apr. 29, 2026. The campaign plan itself '
                 'was not found, so Medium.'),
        'extra_sources': [SPECTRUM, LD307],
        'apply': set_fields(
            text=('In an "Agency over AI" plan released as a candidate for governor, Jackson proposed requiring AI companies that bring data '
                  'centers to Maine to build their own power sources and pay for the upgrades they require, and pledged to regulate data '
                  'centers so they don\'t "raise power bills, drain the local water supply or make nearby homes unlivable." He said he would '
                  'have signed LD 307, the data center moratorium vetoed in April 2026.'),
            source=MMS, publishedDate='2026-06-03'),
    },
    'cr-me-sen-jackson-2': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in the Maine Morning Star (June 3, 2026: employers blaming mass layoffs on AI "will lose every state contract and '
                 'tax break"); Spectrum confirms the worker safeguards and transparency for state AI use. Date corrected to the June 3 '
                 'release. The campaign plan itself was not found, so Medium.'),
        'extra_sources': [SPECTRUM],
        'apply': set_fields(source=MMS, publishedDate='2026-06-03'),
    },
    'cr-me-sen-jackson-3': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in Newsweek\'s report (Oct. 27, 2026) of the Oct. 13 debate: data centers must not raise electricity rates or hurt '
                 'water quality, and "there has to be real parameters, real guidelines". His emphasis on union construction and maintenance '
                 'jobs was not confirmed and is removed. No playable recording, so Medium.'),
        'unconfirmed': ['An original recording or transcript of the debate exchange'],
        'apply': set_fields(text=('At the Oct. 13 debate Jackson said data centers built in Maine cannot raise electricity rates or hurt water '
                                  'quality, and said "there has to be real parameters, real guidelines to how we\'re going to do this."')),
    },
    'cr-me-sen-jackson-4': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected sources: the Bangor Daily News (Sept. 16, 2026) reports his campaign\'s criticism of Collins for backing Energy '
                 'Secretary Chris Wright; the view that the AI race needs to slow down or stop is attributed to Jackson by The American '
                 'Prospect (Oct. 16, 2026), not by the September report. Both rest on news reports, so Medium.'),
        'extra_sources': [BDN],
        'unconfirmed': ['A primary recording, transcript or campaign text with the slow-down-or-stop statement'],
        'apply': set_fields(text=('Jackson said the AI race needs to slow down or stop, as reported by The American Prospect in October 2026; '
                                  'in September his campaign criticized Collins for backing Energy Secretary Chris Wright, a data center '
                                  'proponent.'),
                            source=PROSPECT, publishedDate='2026-10-16'),
    },
    'cr-me-sen-jackson-5': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected source: the quotation ("She\'s concerned more about big business than she is about workers") is in Central Maine\'s '
                 'Apr. 28, 2026 report on a weekend gubernatorial debate, not in the Prospect article. The legislative record confirms the '
                 'veto (Apr. 24) and that it was sustained (Apr. 29). News-based, so Medium.'),
        'extra_sources': [LD307],
        'apply': set_fields(text=('At a gubernatorial debate in April 2026, Jackson criticized Gov. Janet Mills\'s Apr. 24 veto of LD 307, the '
                                  'state\'s temporary moratorium on large data centers, saying "She\'s concerned more about big business than '
                                  'she is about workers." The veto was sustained on Apr. 29.'),
                            source=CENTRAL_MAINE),
    },
    'cr-oh-sen-brown-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed on his campaign\'s own post (Aug. 10, 2026), which describes the TV ads already running: Husted "cut out-of-control '
                 'sweetheart tax deals" and fast-tracked approvals while residents\' utility bills soared. The "electricity bills explode" '
                 'and "face of data centers" wording was not confirmed verbatim and is removed; the ads ran from July (E&E News, July 14), '
                 'not September. This confirms what the campaign said, not that the accusations are true.'),
        'apply': chain(
            set_fields(text=('Brown\'s campaign accused Husted of cutting "out-of-control sweetheart tax deals" for data centers and fast-tracking '
                             'their approval while residents watched their utility bills rise, a theme of TV ads it ran from July 2026.'),
                       source=BROWN_POST, publishedDate='2026-08-10'),
            headline('cr-oh-sen-brown-1', 'Ads tie Husted to data center tax deals, power bills')),
    },
    'cr-oh-sen-brown-2': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed: his campaign post (Aug. 10, 2026) says "Communities should have a say"; the call to end Ohio\'s data center tax '
                 'breaks is confirmed by the Ohio Capital Journal report the record cites, so Medium.'),
        'extra_sources': [BG_IND],
    },
    'cr-oh-sen-brown-3': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed on his campaign\'s post (Aug. 10, 2026): "Data centers should pay the full cost of the electricity they use." The '
                 'promise was documented by Aug. 10 (an Ohio Capital Journal report that day describes the ad), so the date moves from '
                 'September to Aug. 10.'),
        'apply': set_fields(text=('Brown promised that data centers would "pay the full cost of the electricity they use," in his campaign\'s '
                                  'Aug. 10, 2026 post and in a campaign ad.'),
                            source=BROWN_POST, publishedDate='2026-08-10'),
    },
    'cr-oh-sen-husted-1': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Corrected on the bill text (S. 5028): introduced July 16, 2026 (the release was July 20), and it covers large new loads '
                 'defined as nonresidential IT facilities needing at least 100 megawatts, not large electricity users in general. His release '
                 'confirms Reps. Evans and Castor led the House companion; the bill remains in the Energy and Natural Resources Committee.'),
        'apply': set_fields(text=('Husted introduced the Ratepayer Protection Act (S. 5028, July 16, 2026), which would have state utility '
                                  'regulators consider standards so that data centers and other IT facilities needing at least 100 megawatts '
                                  'pay for the energy and grid upgrades they require. Reps. Gabe Evans and Kathy Castor led the House '
                                  'companion. The bill remains in committee.'),
                            source=S5028, publishedDate='2026-07-16'),
    },
    'cr-oh-sen-husted-2': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed on his Senate release (Sept. 30, 2026) and the roll calls: the House passed the bill 417-3 on Sept. 16 (roll call '
                 '312); a Democrat objected to his unanimous-consent request; cloture on the motion to proceed failed 57-43 on Sept. 30 '
                 '(roll call 254, Husted yea), and the motion was then withdrawn.'),
        'extra_sources': [ROLL_254],
        'apply': set_fields(source=HUSTED_BLOCKED),
    },
    'cr-oh-sen-husted-3': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected source: the exact quotation is printed in a Sept. 20, 2026 public-radio report, not in the Aug. 10 article the '
                 'record cited; his Sept. 17 Senate remarks independently back community choice and ratepayer protection. News-based, so Medium.'),
        'apply': set_fields(source=SPOKANE, publishedDate='2026-09-20'),
    },
    'cr-oh-sen-husted-4': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in the Statehouse News Bureau report (Aug. 17, 2026), the original of the WYSU story: Husted said the tax break '
                 '"should no longer be awarded". The interview was in late July, so the date moves to July 2026. News-based, so Medium.'),
        'apply': set_fields(source=STATENEWS, publishedDate='2026-07'),
    },
    'cr-oh-sen-husted-5': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Corrected on the bill text: S. 2714 was introduced Sept. 4, 2025 (his release was Sept. 8). The text confirms age '
                 'verification, parental protections, limits on sexually explicit chatbot content and recurring notices; the bill remains '
                 'in the Commerce Committee.'),
        'apply': set_fields(source=S2714, publishedDate='2025-09-04'),
    },
    'cr-oh-sen-husted-6': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Corrected on the bill text (S. 5154): introduced July 28, 2026 (his release was July 29), and it requires age assurance (age '
                 'and date of birth), not the original bill\'s commercially verifiable age verification. Kim, the three tiers and the other '
                 'safeguards are confirmed; the bill remains in committee.'),
        'apply': set_fields(text=('Husted and Sen. Andy Kim (D-N.J.) introduced a follow-up chatbot bill (S. 5154, July 28, 2026) setting '
                                  'tiered federal standards for educational, companion and health chatbots used by minors, with age '
                                  'assurance, parental controls and notification, crisis-referral rules, and enforcement by the FTC and '
                                  'state attorneys general.'),
                            source=S5154, publishedDate='2026-07-28'),
    },
    'cr-oh-sen-husted-7': {
        'result': 'confirmed', 'confidence': 'high',
        'note': 'Confirmed by name on the official roll call (vote 363, July 1, 2025: "Husted (R-OH), Yea"); 99-1, Tillis the only no vote.',
        'apply': set_fields(source=ROLL_363),
    },
    'cr-oh-sen-husted-8': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in Axios\'s interview ("Husted sees innovation as a driving force of economic prosperity, creating jobs"); the '
                 'article is dated May 6, 2025, not May 7 (the date in its address). News-based, so Medium.'),
        'apply': set_fields(publishedDate='2025-05-06'),
    },
}
