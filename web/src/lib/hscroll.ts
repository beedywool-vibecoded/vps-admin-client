// Rows that scroll sideways (button groups, page tabs): no scrollbar, and their sides fade where
// more is hidden, so it shows they scroll. `data-fade` is "l", "r", "l r" or absent (all visible).
const SELECTOR = '.segmented, .ptabs, [data-hscroll]';

function update(el: HTMLElement) {
    const max = el.scrollWidth - el.clientWidth;
    const parts: string[] = [];
    if (max > 1) {
        if (el.scrollLeft > 1) parts.push('l');
        if (el.scrollLeft < max - 1) parts.push('r');
    }
    const v = parts.join(' ');
    if ((el.dataset.fade ?? '') !== v) {
        if (v) el.dataset.fade = v;
        else delete el.dataset.fade;
    }
}

const sized = new ResizeObserver((entries) => entries.forEach((e) => update(e.target as HTMLElement)));
const watched = new WeakSet<Element>();

function scan(root: ParentNode) {
    root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        if (!watched.has(el)) {
            watched.add(el);
            sized.observe(el);
        }
        update(el);
    });
}

export function initHScroll() {
    // Scrolling (any row, captured once at the document)
    document.addEventListener(
        'scroll',
        (e) => {
            const t = e.target;
            if (t instanceof HTMLElement && t.matches(SELECTOR)) update(t);
        },
        { capture: true, passive: true }
    );
    // Rows that appear, or whose buttons change
    let queued = false;
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            scan(document);
        });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    scan(document);
}
