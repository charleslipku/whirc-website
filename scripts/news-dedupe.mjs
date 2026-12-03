// 同一篇研究报道常被 Maryland Today 与院系站点各发一次，标题措辞不同、
// 日期相差几天（如 "UMD Study: One-Third of Postpartum Women…" 与
// "Why a third of postpartum women…"）。按标题关键词重合度识别为同一报道，
// 只保留一条。

const STOP = new Set(
  'a an the of to in on for and or with by from as at is are that who how what why new study umd s its their this into can'.split(' ')
);

// 标题 → 关键词集合（去停用词、取前 5 个字母作粗略词干，"$3.5M" 与 "$3.5m" 视为同一词）
function titleTokens(title) {
  return new Set(
    title
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9.]+/g, ' ')
      .split(' ')
      .map((w) => w.replace(/\.$/, ''))
      .filter((w) => w && !STOP.has(w))
      .map((w) => w.slice(0, 5))
  );
}

// 重合词数 / 较短标题的词数。实测同一报道 ≥ 0.8，不同报道 ≤ 0.33
function similarity(a, b) {
  const A = titleTokens(a);
  const B = titleTokens(b);
  if (A.size === 0 || B.size === 0) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared += 1;
  return shared / Math.min(A.size, B.size);
}

const SIMILARITY_THRESHOLD = 0.6;
const MAX_DAYS_APART = 14;

// 同一报道保留哪条：Maryland Today（全校官方新闻）优先于院系站点，其次保留较新的
function rank(item) {
  return item.source?.startsWith('Maryland Today') ? 1 : 0;
}

/** 输入按日期倒序的列表，返回去掉重复报道后的列表（顺序不变） */
export function dedupeStories(items) {
  const kept = [];
  for (const item of items) {
    const dupIndex = kept.findIndex(
      (k) =>
        Math.abs(new Date(k.date) - new Date(item.date)) / 864e5 <= MAX_DAYS_APART &&
        similarity(k.title, item.title) >= SIMILARITY_THRESHOLD
    );
    if (dupIndex === -1) {
      kept.push(item);
      continue;
    }
    const [winner, loser] =
      rank(item) > rank(kept[dupIndex]) ? [item, kept[dupIndex]] : [kept[dupIndex], item];
    // Maryland Today 简讯常没有配图，借用被去掉那条的图
    kept[dupIndex] = winner.image || !loser.image ? winner : { ...winner, image: loser.image };
  }
  return kept.sort((a, b) =>
    a.date === b.date ? a.link.localeCompare(b.link) : a.date < b.date ? 1 : -1
  );
}
