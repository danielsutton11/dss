// ════════════════════════════════════════════════════════════════════════
// Recruiting-panel priority rules
// ════════════════════════════════════════════════════════════════════════
//
// Pure functions so they can be tested without the page. Items come from
// computeCrimeInfo(): { paused, empty, remaining, timeToPause, blocked,
// difficulty, meetsMin }. Rule types must match the OC service.

const HOUR = 3600;

const hasCountdown = (it) => it.timeToPause != null && isFinite(it.timeToPause);
const byNum = (x, y, dir = 1) => {
    const ax = x == null || !isFinite(x) ? Infinity : x;
    const ay = y == null || !isFinite(y) ? Infinity : y;
    return ax === ay ? 0 : (ax < ay ? -dir : dir);
};

// Rule library — must match the server's rule types.
const RULES = {
    PAUSED_FIRST: {
        matches: (it) => it.paused,
        cmp: (a, b) => (a.empty - b.empty) || byNum(a.remaining, b.remaining),
    },
    PAUSING_WITHIN: {
        matches: (it, p) => !it.paused && hasCountdown(it) && it.timeToPause < (Number(p.hours) || 24) * HOUR,
        cmp: (a, b) => byNum(a.timeToPause, b.timeToPause) || (a.empty - b.empty),
    },
    RECRUITING: {
        matches: (it) => !it.paused && !hasCountdown(it),
        cmp: (a, b) => (b.empty - a.empty) || byNum(a.remaining, b.remaining),
    },
    HIGHEST_DIFFICULTY_MET: {
        matches: (it) => it.meetsMin,
        cmp: (a, b) => byNum(b.difficulty, a.difficulty) || byNum(a.timeToPause, b.timeToPause),
    },
    EVERYTHING_ELSE: {
        matches: () => true,
        cmp: (a, b) => byNum(a.timeToPause, b.timeToPause) || (a.empty - b.empty),
    },
};

/** Index of the first rule a crime matches; rules.length when none do. */
function ruleTier(item, rules) {
    for (let i = 0; i < rules.length; i++) {
        const r = RULES[rules[i].type];
        if (r && r.matches(item, rules[i].params || {})) return i;
    }
    return rules.length;
}

/** Sorts open crimes by the faction's rules. Blocked go last; no rules keeps Torn's order. */
function sortByRules(items, rules) {
    const open = items.filter(it => !it.blocked);
    const blocked = items.filter(it => it.blocked);
    if (!rules.length) return { ordered: [...open, ...blocked], ranked: false };
    open.forEach(it => { it.tier = ruleTier(it, rules); });
    open.sort((a, b) => {
        if (a.tier !== b.tier) return a.tier - b.tier;
        const rule = a.tier < rules.length ? RULES[rules[a.tier].type] : RULES.EVERYTHING_ELSE;
        return rule.cmp(a, b);
    });
    return { ordered: [...open, ...blocked], ranked: true };
}

export { RULES, ruleTier, sortByRules };
