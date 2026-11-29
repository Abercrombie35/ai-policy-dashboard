# Decisions for batch 14, claim by claim (bills). Rule used throughout: when the official record confirms a bill's
# identity, sponsor and status and only the fine print of its provisions is unchecked, it is confirmed at Medium; when
# the sponsor or status itself is unconfirmed, it is partly confirmed at Low.

TLO = 'https://capitol.texas.gov/BillLookup/History.aspx?LegSess=89R&Bill='
MI = 'https://legislature.mi.gov/Bills/Bill?ObjectName='

DECISIONS = {
    'tx-89r-sb6': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on the enrolled bill analysis and Texas Legislature Online: Sen. Phil King\'s SB 6 sets large-load interconnection and '
                 'emergency-curtailment rules and was signed June 20, 2025, effective immediately. No line was quoted, so Medium.'),
        'extra_sources': [{'title': 'Texas Legislature Online: SB 6 history', 'url': TLO + 'SB6'}],
        'apply': set_fields(statusNote='Signed June 20, 2025; effective immediately.'),
    },
    'tx-89r-sb1964': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed on the enrolled bill analysis ("Requires DIR to establish and administer a program to support eligible entities") and the '
                 'bill history: Sen. Tan Parker\'s SB 1964 was signed June 20, 2025, effective Sept. 1, 2025.'),
        'extra_sources': [{'title': 'Texas Legislature Online: SB 1964 history', 'url': TLO + 'SB1964'}],
        'apply': set_fields(statusNote='Signed June 20, 2025; effective Sept. 1, 2025.'),
    },
    'tx-89r-sb20': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on Texas Legislature Online: Sen. Pete Flores\'s SB 20 was signed June 20, 2025, "Effective on 9/1/25". The enrolled text '
                 'would not open, so the offense definitions and short title were not checked (Medium).'),
        'unconfirmed': ['The offense definitions and short title, from the enrolled text.'],
        'apply': set_fields(statusNote='Signed June 20, 2025; effective Sept. 1, 2025.',
                            source={'title': 'Texas Legislature Online: SB 20 history', 'url': TLO + 'SB20'}),
    },
    'tx-89r-hb581': {
        'result': 'partly-confirmed', 'confidence': 'low',
        'note': ('Partly confirmed: the enacted text confirms liability for AI tools used to create sexual material harmful to minors, effective Sept. '
                 '1, 2025, with definitions and conditions. Rep. Mary González\'s sponsorship and the June 20 signing were not checked on the bill '
                 'history.'),
        'unconfirmed': ['Rep. Mary González\'s sponsorship.', 'The June 20, 2025 signing date.'],
    },
    'tx-89r-sb441': {
        'result': 'confirmed', 'confidence': 'high',
        'note': ('Confirmed on the enrolled bill analysis ("without the effective consent of the person appearing to be depicted") and the bill '
                 'history: Sen. Juan "Chuy" Hinojosa\'s SB 441 was signed June 20, 2025, effective Sept. 1, 2025.'),
        'extra_sources': [{'title': 'Texas Legislature Online: SB 441 history', 'url': TLO + 'SB441'}],
        'apply': set_fields(statusNote='Signed June 20, 2025; effective Sept. 1, 2025.'),
    },
    'tx-90r-sb338': {
        'result': 'partly-confirmed', 'confidence': 'low',
        'note': ('Partly confirmed: the introduced text ("relating to data centers") contains the cooling and tax-incentive provisions. The Nov. 12 '
                 'filing date, status and every condition in the long bill were not checked; the bill history gave no usable content.'),
        'unconfirmed': ['The Nov. 12, 2026 filing date and status.', 'Every cooling, reporting, disconnection and cleanup condition.'],
    },
    'mi-hb4668': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected on the legislature\'s record: Rep. Sarah Lightner introduced HB 4668 on June 24, 2025, and its last action is re-referral to '
                 'the Committee on Communications and Technology on Mar. 19, 2026; there was no May referral to Rules. The safety-protocol, audit '
                 'and whistleblower provisions were not checked against the full text (Medium).'),
        'unconfirmed': ['The safety-protocol, audit and whistleblower provisions, against the full text.'],
        'apply': set_fields(statusNote='Introduced June 24, 2025; re-referred to the Committee on Communications and Technology on Mar. 19, 2026; no later action.',
                            source={'title': 'Michigan Legislature: House Bill 4668 of 2025', 'url': MI + '2025-HB-4668'}),
    },
    'mi-hb5899': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected on the legislature\'s record: Rep. Jaime Greene introduced HB 5899 on Apr. 23, 2026; it was reported with a recommendation '
                 'for referral to the Committee on Rules, and the House concurred on May 19, 2026. The board and the confidentiality and human-review '
                 'conditions were not checked against the full text (Medium).'),
        'unconfirmed': ['The three-member board and the confidentiality and human-review conditions, against the full text.'],
        'apply': set_fields(statusDate='2026-05-19',
                            statusNote='Introduced Apr. 23, 2026; referred to the Committee on Rules on May 19, 2026.',
                            source={'title': 'Michigan Legislature: House Bill 5899 of 2026', 'url': MI + '2026-HB-5899'}),
    },
    'mi-hb4536-4537': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on the legislature\'s record for HB 4536: Rep. Carrie Rheingans\'s bill was re-referred to the Committee on Communications '
                 'and Technology on Mar. 19, 2026. HB 4537\'s status and both bills\' exact restrictions were not checked (Medium).'),
        'unconfirmed': ['HB 4537\'s status and scope.', 'The exact restrictions and exceptions in both bills.'],
        'apply': set_fields(statusNote='HB 4536 re-referred to the Committee on Communications and Technology on Mar. 19, 2026.',
                            source={'title': 'Michigan Legislature: House Bill 4536 of 2025', 'url': MI + '2025-HB-4536'}),
    },
    'mi-sb761-763': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on the legislature\'s records: SB 761 (Bayer), SB 762 (Shink) and SB 763 (Geiss) were introduced Dec. 18, 2025 and referred '
                 'to the Committee on Energy and Environment. The 2-million-gallon threshold and the reporting and cost provisions were not checked '
                 'against the text (Medium).'),
        'unconfirmed': ['The 2-million-gallon threshold and the reporting and cost-allocation provisions.'],
        'extra_sources': [{'title': 'Michigan Legislature: Senate Bill 762 of 2025', 'url': MI + '2025-SB-0762'},
                          {'title': 'Michigan Legislature: Senate Bill 763 of 2025', 'url': MI + '2025-SB-0763'}],
        'apply': set_fields(statusNote='Introduced Dec. 18, 2025 and referred to the Committee on Energy and Environment.',
                            source={'title': 'Michigan Legislature: Senate Bill 761 of 2025', 'url': MI + '2025-SB-0761'}),
    },
    'mi-sb1046-1051': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in the Senate Democrats\' June 18, 2026 announcement, and all six bill histories show them referred to the Committee on '
                 'Energy and Environment with no passage. The numeric thresholds were not checked against the text, and odd Sept. 10 entries list '
                 'Sen. Veronica Klinefelt on SB 1048 and SB 1050 (Medium).'),
        'unconfirmed': ['The numeric thresholds and exceptions, against the text.', 'The meaning of Sept. 10 history entries naming Sen. Veronica Klinefelt on SB 1048 and SB 1050.'],
        'apply': set_fields(statusNote='Referred to the Committee on Energy and Environment; no passage recorded.'),
    },
    'mi-hb6135-6142': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Corrected on the legislature\'s records: all eight bills were introduced June 25, 2026 and referred to the Committee on Government '
                 'Operations, each with its own author (Andrews, Wooden, Grant, Jason Morgan, Scott, Foreman, Farhat and Rheingans for HB 6135-6142). '
                 'The provisions were not checked against the text (Medium).'),
        'unconfirmed': ['The cooling, noise, labor, agreement and financial-assurance provisions, against the text.'],
        'apply': set_fields(
            sponsors=[{'name': 'Joey Andrews', 'party': 'Democratic', 'role': 'HB 6135', 'linkedCandidateId': None},
                      {'name': 'Jason Morgan', 'party': 'Democratic', 'role': 'HB 6138', 'linkedCandidateId': None},
                      {'name': 'Carrie Rheingans', 'party': 'Democratic', 'role': 'HB 6142', 'linkedCandidateId': None}],
            sponsorsNote='HB 6136, 6137 and 6139-6141 are by Reps. Wooden, Grant, Scott, Foreman and Farhat (first names not shown in the record checked).',
            statusNote='Introduced June 25, 2026 and referred to the Committee on Government Operations; no later action.',
            source={'title': 'Michigan Legislature: House Bill 6135 of 2026', 'url': MI + '2026-HB-6135'}),
    },
    'ct-2025-sb1295': {
        'result': 'not-confirmed', 'confidence': 'low',
        'note': 'Not confirmed: neither official copy of Public Act 25-113 would open, so the signing date, sponsors and provisions are unchecked.',
    },
    'ct-2026-sb4': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed by the Attorney General ("Connecticut enacted Public Act 26-64 (\'SB4\') in May of this year"), with expanded privacy rights '
                 'from Oct. 1, and the governor\'s bill notification confirms the May 27 signature. The full sponsor list and every provision were '
                 'not checked against the enacted text (Medium).'),
        'unconfirmed': ['The complete sponsor list.', 'Every restriction, exception and start date, against the enacted text.'],
        'extra_sources': [{'title': 'State of Connecticut: Governor\'s 2026 bill notification (May 27 signings)',
                           'url': 'https://portal.ct.gov/governor/-/media/office-of-the-governor/bill-notifications/2026/bill-notification-2026-11.pdf?rev=ad8315ea7f1a4afda0d85c5c1f828d33'}],
    },
    'ct-2026-hb5312': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in the governor\'s bill notification: HB 5312 was signed May 26, 2026 as Public Act 26-55. The civil remedy, 48-hour removal, '
                 'penalties, effective date and sponsors were not checked against the enacted text, which would not open (Medium).'),
        'unconfirmed': ['The civil remedy, 48-hour removal, penalties and effective date, against the enacted text.', 'The sponsors.'],
        'apply': set_fields(statusNote='Public Act 26-55, signed May 26, 2026.',
                            source={'title': 'State of Connecticut: Governor\'s 2026 bill notification (May 26 signings)',
                                    'url': 'https://portal.ct.gov/governor/-/media/office-of-the-governor/bill-notifications/2026/bill-notification-2026-10.pdf'}),
    },
    'ct-2026-hb5469': {
        'result': 'not-confirmed', 'confidence': 'low',
        'note': ('Not confirmed: the committee report and bill history would not open, so the committee vote, the 50 MW threshold, the supply '
                 'requirement, the tariff deadline and the date it died are unchecked.'),
    },
    'ca-2026-sb1119': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in the governor\'s Sept. 10, 2026 signing release: Adam\'s Law with "independent child safety audits and annual risk '
                 'assessments", crisis protocols, parental controls and alerts when a child turns off safeguards. The private right of action\'s '
                 'scope and the full author list were not checked (Medium).'),
        'unconfirmed': ['The scope of the private right of action.', 'The complete author and coauthor list.'],
    },
    'ca-2025-ab316': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in Assemblymember Maggy Krell\'s Oct. 13, 2025 release: the law bars defendants "from asserting as a defense that the '
                 'artificial intelligence autonomously caused harm to the plaintiff". The Jan. 1, 2026 start date was not checked (Medium).'),
        'unconfirmed': ['The Jan. 1, 2026 effective date.'],
        'apply': set_fields(source={'title': 'Assemblymember Maggy Krell: Governor signs bill that will help ensure accountability for AI harm (Oct. 13, 2025)',
                                    'url': 'https://krell.asmdc.org/press-releases/20251013-governor-signs-bill-will-help-ensure-accountability-ai-harm'}),
    },
    'ca-2025-ab621': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in the governor\'s Oct. 13, 2025 signing release, which lists the expanded deepfake accountability among its child-protection '
                 'bills. The exact knowledge and recklessness standards and the claims for minors and against service providers were not checked '
                 'against the text (Medium).'),
        'unconfirmed': ['The exact knowledge and recklessness standards.', 'The scope of claims for minors and against service providers.'],
    },
    'ca-2025-sb524': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed in Sen. Jesse Arreguín\'s Oct. 13, 2025 release: the law requires agencies "to disclose when Artificial Intelligence (AI) is '
                 'used" in police reports and to keep the first draft as long as the final report. Corrected: his party (Democratic) is now confirmed. '
                 'The each-page wording and Jan. 1 start date were not checked (Medium).'),
        'unconfirmed': ['The each-page and draft-report wording, against the enacted text.', 'The Jan. 1, 2026 effective date.'],
        'apply': set_fields(
            sponsors=[{'name': 'Jesse Arreguín', 'party': 'Democratic', 'role': 'author', 'linkedCandidateId': None}], sponsorsNote=None,
            statusDate='2025-10-13', statusNote='Signed Oct. 13, 2025.',
            summary=('Requires law enforcement agencies to disclose when an official report was written fully or partly with AI, and to keep the first '
                     'draft as long as the final report.'),
            source={'title': 'Sen. Jesse Arreguín: Governor signs bill requiring law enforcement to disclose use of AI in police reports (Oct. 13, 2025)',
                    'url': 'https://sd07.senate.ca.gov/news/governor-signs-bill-requiring-law-enforcement-disclose-use-ai-police-reports'}),
    },
    'ca-2025-ab93': {
        'result': 'corrected', 'confidence': 'high',
        'note': ('Confirmed in the governor\'s legislative update of Oct. 11, 2025 ("AB 93 by Assemblymember Diane Papan (D-San Mateo) - Water resources: '
                 'data centers"). Corrected the date: Oct. 11 was the veto; Oct. 14 was Papan\'s statement, which confirms the water-use reporting the '
                 'bill proposed.'),
        'extra_sources': [{'title': 'Assemblymember Diane Papan: Governor vetoes Papan bill to track data center water use (Oct. 14, 2025)',
                           'url': 'https://papan.asmdc.org/press-releases/20251014-governor-vetoes-papan-bill-track-data-center-water-use'}],
        'apply': set_fields(statusDate='2025-10-11',
                            statusNote='Vetoed Oct. 11, 2025; the governor did not want rigid reporting rules without knowing the impact.',
                            source={'title': 'Office of the Governor of California: Legislative update 10.11.25',
                                    'url': 'https://www.gov.ca.gov/2025/10/11/governor-newsom-issues-legislative-update-10-11-25/'}),
    },
    'us-s3062-guard-act': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed in Sen. Josh Hawley\'s Apr. 30, 2026 release: the GUARD Act passed the Judiciary Committee unanimously and would "Ban AI '
                 'companies from providing AI companions ... to minors", with age verification and disclosure. Its floor status and criminal '
                 'provisions were not checked (Medium).'),
        'unconfirmed': ['Its floor status.', 'Every criminal-liability element, against the reported text.'],
    },
    'us-s4591-no-fakes-act': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed on the reported Senate text: the NO FAKES Act of 2026 creates a federal right over digital replicas. Corrected the date: the '
                 'reported text is dated June 24, 2026 (introduced May 20). The June 18 committee vote, the House companion\'s sponsors and the '
                 'October objection rest on news reports (Medium).'),
        'unconfirmed': ['The June 18 committee vote and its unanimity.', 'H.R. 8915\'s sponsors.', 'The October objection and floor status.'],
        'apply': set_fields(
            statusDate='2026-06-24',
            statusNote=('Introduced May 20, 2026; reported by the Senate Judiciary Committee (reported text dated June 24, 2026). A request to pass it by '
                        'unanimous consent was reported blocked in October 2026.'),
            summary=('Would create a federal right to sue over unauthorized AI digital replicas of a person\'s voice or likeness; the Senate Judiciary '
                     'Committee reported it in June 2026, and a unanimous-consent request to pass it was reported blocked in October.'),
            source={'title': 'GovInfo: S. 4591, NO FAKES Act of 2026 (reported in the Senate, June 24, 2026)',
                    'url': 'https://www.govinfo.gov/content/pkg/BILLS-119s4591rs/pdf/BILLS-119s4591rs.pdf'}),
    },
    'us-hr9925-frontier-act': {
        'result': 'corrected', 'confidence': 'medium',
        'note': ('Confirmed on the introduced text and Rep. Jay Obernolte\'s announcement: the bipartisan FRONTIER Act sets transparency and oversight '
                 'rules for frontier AI developers. Corrected the date to July 23, 2026 (not September). Its committee status, tiers, audits and '
                 'preemption were not checked against the full text (Medium).'),
        'unconfirmed': ['Its committee status.', 'Every tier, audit condition and national-preemption provision.'],
        'apply': set_fields(statusNote='Introduced July 23, 2026.',
                            source={'title': 'GovInfo: H.R. 9925, FRONTIER Act (introduced July 23, 2026)',
                                    'url': 'https://www.govinfo.gov/content/pkg/BILLS-119hr9925ih/pdf/BILLS-119hr9925ih.pdf'}),
    },
    'us-s4213': {
        'result': 'confirmed', 'confidence': 'medium',
        'note': ('Confirmed on the introduced text and Sen. Dick Durbin\'s announcement: introduced Mar. 25, 2026, with energy and water reporting to '
                 'states. Its committee status and enforcement provisions were not checked (Medium).'),
        'unconfirmed': ['Its committee status.', 'All enforcement conditions and agency responsibilities.'],
        'apply': set_fields(source={'title': 'GovInfo: S. 4213, Data Center Water and Energy Transparency Act of 2026 (introduced Mar. 25, 2026)',
                                    'url': 'https://www.govinfo.gov/content/pkg/BILLS-119s4213is/pdf/BILLS-119s4213is.pdf'}),
    },
}
