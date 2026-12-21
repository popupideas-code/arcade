// Whittle's rules and prices. The page and the leaderboard server (server/worker.js) both load this
// file, so a change here applies to both.
globalThis.WHITTLE = (() => {
  // Chances, clue letters in the wrong spot, clue letters in the right spot, and the most common
  // words allowed to fit the clue (keeps the short stages fair).
  const STAGES = [
    { tries: 6, wrong: 0, right: 0, fit: Infinity },
    { tries: 5, wrong: 2, right: 0, fit: Infinity },
    { tries: 4, wrong: 2, right: 1, fit: Infinity },
    { tries: 3, wrong: 2, right: 1, fit: 12 },
    { tries: 2, wrong: 1, right: 2, fit: 4 },
    { tries: 1, wrong: 1, right: 2, fit: 1 },
  ];
  const START = 100;     // money at the start of a run
  const HINTS = 2;       // hints you can buy per word
  const HARD = 1.5;      // hard mode pays this much more
  const winPay = (stage, left, mult = 1) => Math.round((100 * (stage + 1) + 50 * left) * mult);
  const hintCost = (stage, bought) => 50 * (stage + 1) * (bought + 1);
  const lifeCost = stage => 75 * (stage + 1);

  // Works out a finished daily run's money from its history, or returns null if it breaks the rules.
  // Each entry is one word: st stage, g guesses used, w 1 if solved, h hints bought.
  function replay(hist, hard) {
    if (!Array.isArray(hist) || !hist.length || hist.length > 7) return null;
    let money = START, stage = 0, life = false;
    for (let i = 0; i < hist.length; i++) {
      const { st, g, w, h } = hist[i] || {}, last = i === hist.length - 1, tries = STAGES[stage].tries;
      if (st !== stage || !Number.isInteger(g) || g < 1 || g > tries || !Number.isInteger(h) || h < 0 || h > HINTS) return null;
      for (let k = 0; k < h; k++) { money -= hintCost(stage, k); if (money < 0) return null; }
      if (w) {
        money += winPay(stage, tries - g, hard ? HARD : 1);
        if (stage === 5) return last ? { money, stage, cleared: true } : null;
        if (last) return null;
        stage++;
      } else {
        if (g !== tries) return null;
        if (last) return { money, stage, cleared: false };
        if (life || money < lifeCost(stage)) return null;
        life = true; money -= lifeCost(stage);
      }
    }
    return null;
  }
  return { STAGES, START, HINTS, HARD, winPay, hintCost, lifeCost, replay };
})();
