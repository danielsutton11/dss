import { registerModule } from '../../core/registry.js';
import guide from './guide.html?raw';

// ════════════════════════════════════════════════════════════════════════
// Visible Bonus
// Based on "Visible Bonus" v2.4 by Elvay [3095345]
// Adds a coloured tag (CRIT, GRENADE, bonus names...) to the start of each
// attack log line so special events stand out.
// ════════════════════════════════════════════════════════════════════════

registerModule('visible-bonus', {
name: 'Visible Bonus',
version: '1.0',
description: 'Adds a coloured tag to each attack log line showing the hit type (crit, grenade, weapon bonus, leave/hosp/mug), on the attack page and attack logs.',
pages: ['/page.php?sid=attack'], // also matches sid=attackLog
guide,
init() {
    const EXCLUSIONS = ['damage', 'miss', 'reloading'];

    GM_addStyle(`
        .dss-vb-tag {
            display: inline-block;
            width: fit-content;
            color: #fff;
            font-size: 11px;
            font-weight: bold;
            border-radius: 5px;
            padding: 2px 4px;
            margin: 0 6px 0 0;
            text-transform: uppercase;
        }
    `);

    function colorByType(type) {
        switch (type) {
            case 'crit':
                return '#FF0000';
            case 'leave':
            case 'hospitalize':
            case 'mug':
            case 'lose':
                return '#000000';
            case 'grenade':
                return '#FFA500';
            default:
                return '#0000FF';
        }
    }

    function prepareBox(sp, m) {
        if (!sp || !m) return;
        if (m.querySelector('.dss-vb-tag')) return;

        const type = sp.className
            .replace('attacking-events-', '')
            .replace('standart-', '')
            .replace('attack-', '')
            .replace('critical-hit', 'crit')
            .replace('-use', '')
            .trim();

        if (EXCLUSIONS.includes(type)) return;

        const tag = document.createElement('span');
        tag.className = 'dss-vb-tag';
        tag.textContent = type;
        tag.style.background = colorByType(type);
        m.prepend(tag);
    }

    function processVisibleBonus() {
        document.querySelectorAll('li[class^="row___"]').forEach(e => {
            const span = e.querySelector('span[class^="attacking-events-"]');
            const msg = e.querySelector('span[class^="message___"]');
            prepareBox(span, msg);
        });
    }

    // Batch bursts of mutations into one pass per frame
    let queued = false;
    const observer = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            processVisibleBonus();
        });
    });

    observer.observe(document.body, { childList: true, subtree: true });
    processVisibleBonus();
}
});
