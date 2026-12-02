# Coding guide (decision rules for codebook 1.1; guide revision rc3)

The codebook lists each dimension's categories by label. This guide adds the decision rules a coder (person or model)
applies to one item: a candidate record (what a candidate said, proposed or did) or a bill (a bill, law or official
action). Code only what the item's own text supports. Do not use outside knowledge of the politician.

## Regulatory orientation (one value)

The item's overall stance on regulating AI or data centers.

- `precautionary`: puts preventing harm first. Favours binding limits, pauses or moratoriums, strict preconditions,
  strong liability, or public control, even at the cost of slower development or buildout.
- `balanced`: supports development or buildout **and** specific, targeted safeguards. Examples: build data centers but
  make them pay their own power costs; ban a few specific harmful uses while promoting AI.
- `innovation-first`: puts speed, growth and competitiveness first. Opposes or minimises new rules, prefers voluntary
  approaches, deregulation or faster permitting, or backs preemption mainly to lift burdens on industry.
- `unclear`: the item does not reveal an orientation (purely descriptive, procedural or mixed without a lean).

Decision rules, applied in this order (added in rc2 after the first reliability test, where agreement on this
dimension was low):

1. **Data centers.** A pause, moratorium or halt on new data centers or their grid connections: `precautionary`.
   Allowing buildout on conditions (they pay their own power and grid costs, local say over siting, water limits,
   ending or conditioning tax breaks, job guarantees): `balanced`. Faster permitting, new incentives or treating
   opposition as a threat to competitiveness: `innovation-first`.
2. **Preemption.** Supporting preemption to remove a "patchwork" or burdens on industry: `innovation-first`. Supporting
   a national standard that is itself binding and protective: `balanced`. Opposing preemption or defending states'
   power to regulate (including votes against a moratorium on state AI laws): `balanced`, or `precautionary` if the
   item also calls for broad binding rules.
3. **Broad binding regimes.** Licensing, testing, audits or liability across AI developers, comprehensive risk-based
   laws (such as the EU AI Act), freezes of powerful AI or public control, with no pro-development framing:
   `precautionary`.
4. **One narrow harm.** Rules against one specific harm (deepfakes, child safety, intimate images, use of a person's
   likeness, AI in a single setting such as insurance claims or therapy): `balanced`.
5. **Security.** Export controls, chip security or foreign-technology limits: `balanced`.
6. **Investment and growth.** Public funding, workforce or research programmes framed around growth or
   competitiveness: `innovation-first`; paired with protections for workers or the public: `balanced`.
7. **`unclear`** only when the item gives no policy direction at all (a purely factual or procedural note).

## Level of government (several allowed)

The level or levels at which the item's policy acts or that it is directed at.

- `federal`: the national government. In the U.S., Congress, federal agencies and the President; abroad, the national
  parliament and government (for France, French national law and the French state).
- `state`: sub-national government: U.S. states (legislature, governor, agencies, attorney general) and local
  governments (counties, cities, utilities commissions).
- `international`: the EU, international agreements and bodies, or relations with other countries.
- `preemption`: the item takes a position on whether national law should override state AI laws (for or against).
  Add it alongside the level(s) above.

## Policy instruments (several allowed; may be empty)

The policy tools the item proposes, enacts, uses or explicitly argues about. Leave empty for general rhetoric with
no tool.

- `disclosure`: labelling, transparency, notices, reporting duties, public disclosure (including data center energy and
  water reporting, and studies the government must publish).
- `audits`: testing, evaluations, risk or impact assessments, audits.
- `liability`: legal liability and enforcement: penalties, private rights of action, lawsuits, criminal offences,
  attorney-general investigations or enforcement against harms.
- `licensing`: a licence, permit, certification or government approval required before developing, deploying, selling
  or connecting (including export licences and approval of grid connections).
- `bans`: prohibitions of specific uses, products or conduct, and moratoriums, pauses, freezes or halts (including
  pauses on new data centers or on grid connections).
- `funding`: public money: grants, investment, subsidies, tax incentives (granting or repealing them), training or
  research programmes.
- `procurement`: rules for how government buys or uses AI.
- `voluntary-standards`: voluntary commitments, industry standards, frameworks, pledges, codes of conduct.

## Issue areas (several allowed; at least one)

- `safety`: risks from AI systems in general: frontier or high-risk models, catastrophic risk, reliability, broad AI
  governance.
- `labor`: jobs, wages, unions, retraining, employment effects (including job promises from data centers).
- `privacy`: personal data, surveillance, biometrics, use of a person's name, image or likeness.
- `child-safety`: minors, chatbots and children, child sexual abuse material.
- `deepfakes-elections`: deepfakes and synthetic media, election integrity.
- `discrimination`: bias, civil rights, algorithmic discrimination.
- `national-security-china`: defence, competition with China, export controls, foreign adversaries, security of
  infrastructure.
- `energy-data-centers`: data centers, electricity prices and the grid, water use, energy supply.
- `innovation-competitiveness`: economic growth, investment, competitiveness, research, "winning the AI race".

## Specificity (one value)

- `general-rhetoric`: broad concern, praise or attack with no stated policy principle ("AI threatens our kids", an
  attack on an opponent's ties to tech companies).
- `stated-principle`: a position on what policy should be, without a specific mechanism ("data centers should pay
  their own way", "states must keep the right to regulate AI").
- `concrete-proposal`: a specific proposal that is not (yet) an official act: a platform plan, a call for a named law,
  moratorium, rule or programme, or a campaign pledge with a mechanism.
- `legislative-action`: an official act by an officeholder or government: introducing, sponsoring or co-sponsoring a
  bill, a recorded vote, signing or vetoing, an executive order, an official directive or letter, an
  attorney-general action, or an enacted law. Bills in the legislation list are `legislative-action`, except an
  official's statement or announced proposal with no bill, which is coded by its content (usually `concrete-proposal`
  or `stated-principle`).

## Evidence type (one value)

What the claim rests on.

- `direct-quote`: the person's own words carry the claim: their own campaign site, post or release, a transcript or
  video of them speaking, or a news report whose main point is a quotation from them.
- `reported`: a summary from news or other third-party reports, including reports with only an incidental quote.
- `voting-record`: a recorded vote.
- `bill`: legislation or an official government document: bill text or status, an executive order, an official letter
  or directive, or a release from a government office (a Senate office, a governor, an attorney general) about an
  official act.
- `questionnaire`: a response to a questionnaire.

## Policy categories (several allowed; at least one)

Descriptions from the codebook:

- `dc-moratorium` (Moratoriums and bans): Pauses or prohibitions on new data centers.
- `dc-ratepayer` (Electricity costs and grid): Making data centers pay for their power and grid upgrades, surcharges, bring-your-own-power rules.
- `dc-tax-incentives` (Tax breaks): Repealing, limiting or opposing tax incentives for data centers.
- `dc-local-control` (Siting and local control): Local votes, local approval and where data centers may be built.
- `dc-water-environment` (Water and environment): Water use, cooling and environmental limits.
- `dc-economy-jobs` (Investment and jobs): Data centers as economic development: investment, jobs and union standards.
- `dc-permitting` (Permitting and faster buildout): Speeding up permits and construction.
- `dc-security` (Security and foreign technology): Security rules for data centers, including limits on foreign technology.
- `dc-transparency` (Disclosure and studies): Reporting duties and studies of data center impacts.
- `ai-comprehensive` (Broad AI governance laws): Laws setting rules across many AI uses, such as Texas TRAIGA or Connecticut SB 5.
- `ai-frontier-safety` (Frontier and high-risk AI safety): Licensing, testing, impact assessments, whistleblower protections or freezes for powerful or high-risk AI.
- `ai-child-safety` (Children, chatbots and online safety): Protections for minors and rules for AI chatbots.
- `ai-deepfakes` (Deepfakes): Election deepfakes and AI-generated intimate images.
- `ai-privacy-surveillance` (Privacy and surveillance): Consumer privacy and limits on AI surveillance, including in the workplace.
- `ai-copyright` (Copyright and creators): Training-data disclosure, copyright compliance and compensation for creators.
- `ai-sovereignty` (Digital sovereignty and European champions): Control over AI and cloud infrastructure, support for European AI companies, public AI investment for sovereignty.
- `ai-chips-china` (Chips and China): Export controls and chip security.
- `ai-national-security` (National security and defense): Cybersecurity, defense uses of AI and security-focused international coordination (chip export rules are under Chips and China).
- `ai-preemption` (Federal vs. state authority): Who may regulate AI: preemption of state laws or protection of state power.
- `ai-consumer-protection` (Consumer protection and enforcement): Enforcement against AI companies under consumer-protection law.
- `ai-workers` (Workers and the AI economy): Jobs, training and sharing the gains from AI.
- `ai-innovation` (Innovation and public investment): Public funding and support for AI development.

Rules: a record sits in one policy area, or both: the areas of its policy positions; with no positions, the data center
area if it has the `energy-data-centers` issue area, otherwise general AI. Choose categories only from its area(s):
`dc-` categories in the data center area, `ai-` categories in general AI. An item covering both areas takes both
only when its positions span both. `dc-moratorium` for any pause, moratorium or ban on new data centers;
`ai-preemption` whenever the item is about federal versus state authority over AI.

## Policy positions (candidate records only; zero or more)

Code a position on a question only when this record itself takes one. Bills carry no positions.

- `preemption`: `supports-preemption` (national rules should displace state AI laws), `mixed` (a national floor with
  room for states, or conflicting signals), `opposes-preemption` (states keep the power to regulate AI).
- `data-centers`: `accelerate` (faster permitting or incentives; opposition seen as a threat to competitiveness),
  `conditional` (allowed if conditions on costs, local say, water, security or jobs are met), `pause` (halt new data
  centers or their grid connections until rules are in place).
- `chip-sales-china`: `allow-sales` (permit sales, for example under licences or a revenue share), `restrict-sales`
  (tighter export controls).
- `safety-rules`: `voluntary` (voluntary commitments and industry standards), `targeted-binding` (specific prohibitions,
  disclosure duties or enforcement against specific harms), `broad-binding` (testing, audits, liability or licensing
  across AI developers), `pause-or-public-control` (freeze powerful AI development or put AI under public ownership or
  control).
- `harmful-content`: `supports-rules` (backs legal limits or enforcement against harmful AI content: sexual deepfakes,
  harms to children, election deepfakes), `opposes-rules`.
- `workers`: `retraining-led` (upskilling and retraining, no new protections), `active-protections` (job or union
  standards, surveillance limits, sharing AI gains with workers).
- `eu-ai-act` (added in rc3, codebook 1.1; EU member states only, never coded for U.S. races): how the EU AI Act should
  be implemented and enforced. `strengthen` (apply it fully and on time, enforce it strictly, or add bans or duties
  beyond it), `implement-as-adopted` (apply it as adopted, with national authorities and support for firms, without
  calling to change it), `delay-or-simplify` (postpone obligations, "stop the clock", narrow or simplify them, or back
  the Commission's Digital Omnibus changes), `reject` (scrap the Act, refuse to apply it, or oppose the national law
  implementing it). Code it only when the record speaks about the AI Act or its national implementation; general calls
  for "less regulation" or "European sovereignty" are not enough. A party's MEPs' vote on the Act or its amendments
  counts for the party when the record says so.
