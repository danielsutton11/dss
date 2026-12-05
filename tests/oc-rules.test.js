import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortByRules } from '../src/modules/crime-prioritiser/rules.js';

const H = 3600;
const crime = (name, o = {}) => ({ name, paused: false, empty: 1, remaining: null, timeToPause: null, blocked: false, difficulty: 5, meetsMin: false, ...o });
const names = (r) => r.ordered.map(i => i.name);

const BUILT_IN = [
    { type: 'PAUSED_FIRST', params: {} },
    { type: 'PAUSING_WITHIN', params: { hours: 24 } },
    { type: 'RECRUITING', params: {} },
    { type: 'EVERYTHING_ELSE', params: {} },
];

test('built-in rule list: paused, pausing soon, recruiting (most empty first), rest', () => {
    const items = [
        crime('later', { remaining: 80 * H, timeToPause: 30 * H }),
        crime('recruit-2empty', { empty: 2 }),
        crime('soon-10h', { remaining: 34 * H, timeToPause: 10 * H }),
        crime('paused-3empty', { paused: true, empty: 3, remaining: 50 * H }),
        crime('recruit-1empty', { empty: 1 }),
        crime('soon-2h', { remaining: 26 * H, timeToPause: 2 * H }),
        crime('paused-1empty', { paused: true, empty: 1, remaining: 70 * H }),
    ];
    assert.deepEqual(names(sortByRules(items, BUILT_IN)), [
        'paused-1empty', 'paused-3empty', 'soon-2h', 'soon-10h', 'recruit-2empty', 'recruit-1empty', 'later',
    ]);
});

test('blocked crimes always go last, in their original order', () => {
    const items = [crime('b1', { blocked: true, paused: true }), crime('a'), crime('b2', { blocked: true })];
    assert.deepEqual(names(sortByRules(items, BUILT_IN)), ['a', 'b1', 'b2']);
});

test('no rules keeps Torn order but still sinks blocked crimes', () => {
    const items = [crime('x', { blocked: true }), crime('y', { paused: true }), crime('z')];
    const r = sortByRules(items, []);
    assert.deepEqual(names(r), ['y', 'z', 'x']);
    assert.equal(r.ranked, false);
});

test('highest difficulty met puts eligible crimes first, hardest first', () => {
    const rules = [{ type: 'HIGHEST_DIFFICULTY_MET', params: {} }, { type: 'EVERYTHING_ELSE', params: {} }];
    const items = [
        crime('lvl3-met', { difficulty: 3, meetsMin: true }),
        crime('lvl9-not', { difficulty: 9 }),
        crime('lvl7-met', { difficulty: 7, meetsMin: true }),
    ];
    assert.deepEqual(names(sortByRules(items, rules)), ['lvl7-met', 'lvl3-met', 'lvl9-not']);
});

test('pausing window uses the hours parameter', () => {
    const rules = [{ type: 'PAUSING_WITHIN', params: { hours: 6 } }];
    const items = [crime('10h', { timeToPause: 10 * H }), crime('5h', { timeToPause: 5 * H })];
    const r = sortByRules(items, rules);
    // 5h matches rule 1; 10h matches nothing and follows, soonest first.
    assert.deepEqual(names(r), ['5h', '10h']);
    assert.equal(r.ordered[0].tier, 0);
    assert.equal(r.ordered[1].tier, 1);
});

test('unknown rule types are ignored', () => {
    const r = sortByRules([crime('a', { timeToPause: 5 * H }), crime('b', { timeToPause: 1 * H })], [{ type: 'NOPE', params: {} }]);
    assert.deepEqual(names(r), ['b', 'a']);
});
