// Where AI ranked among the issues voters named in a poll.
//
// For the voter-priority charts only, "AI" is an umbrella: every issue about
// artificial intelligence or data centers (marked "ai": true in
// src/data/voter-priorities.json) counts, and the one that ranked highest
// stands for AI, shown as "AI (<the poll's wording>)". Ranks are competition
// ranks: items with the same share share a rank, and the next rank skips.
//
// A poll's issue list is either the full published list ("fullList": true)
// or only the top issues the pollster or press released. Only a full list can
// say that AI was not an option, or where it ranked below the top.

export const AI_NAMES = /^(ai|artificial intelligence)$/i;

// "AI (Data centers)"; an issue that is already just "AI" stays "AI".
export const aiLabel = (issue) => (AI_NAMES.test(issue.trim()) ? 'AI' : `AI (${issue})`);

// Among items with the same share, AI items come first, so an AI item tied at
// the cut-off is listed with the top issues rather than after a break.
export function rankIssues(poll) {
  const sorted = [...(poll.issues || [])].sort((a, b) => b.pct - a.pct || (b.ai ? 1 : 0) - (a.ai ? 1 : 0));
  return sorted.map((x) => {
    const above = sorted.filter((y) => y.pct > x.pct).length;
    const tied = sorted.filter((y) => y.pct === x.pct).length > 1;
    return { ...x, rank: above + 1, tied };
  });
}

// status: 'ranked'      AI (or data centers) is on the list, with a rank
//         'not-offered' full closed list, with no AI or data center option
//         'not-named'   full list of open-ended answers, none about AI
//         'unknown'     only the top issues were published
export function aiRank(poll) {
  const ranked = rankIssues(poll);
  const aiItems = ranked.filter((x) => x.ai);
  const best = aiItems[0] || null;
  const total = poll.fullList ? ranked.length : poll.optionsCount || null;
  let status = 'unknown';
  if (best) status = 'ranked';
  else if (poll.fullList || poll.aiOffered === false) status = poll.openEnded ? 'not-named' : 'not-offered';
  return { ranked, best, others: aiItems.slice(1), total, status, published: ranked.length };
}

// One line for summaries and the assistant: where AI ranked, or why it can't be said.
export function aiRankSentence(poll) {
  const { best, others, total, status, published } = aiRank(poll);
  const of = total ? ` of ${total}` : '';
  if (status === 'ranked') {
    const also = others.length ? ` (also on the list: ${others.map((o) => `${o.issue}, rank ${o.rank}${o.tied ? ', tied' : ''}, ${o.pct}%`).join('; ')})` : '';
    const atLeast = poll.fullList ? '' : ' among the issues that could be found';
    return `${aiLabel(best.issue)} ranked ${best.rank}${best.tied ? ' (tied)' : ''}${of}${atLeast}, with ${best.pct}%${also}`;
  }
  if (status === 'not-offered') return `AI and data centers were not among the${of.replace(' of', '')} options`;
  if (status === 'not-named') return `no answer about AI or data centers was among the${of.replace(' of', '')} answers the pollster reported`;
  return `only the top ${published} issues could be found, so where AI ranked is not known`;
}

