import { PDF_ADDED_MEMORIES } from './libraryData.js';

/* Intelligent Automatic Photo Layout Engine:
   Analyzes each photograph's actual dimensions, aspect ratio & orientation
   to compose balanced 1, 2, 3, or 4-photo scrapbook pages. */
export function buildIntelligentPages(memories) {
  // Append the PDF pages without regrouping any previously saved photographs.
  const addedIds = new Set(PDF_ADDED_MEMORIES.map(m => m.id));
  const appendedAt = memories.findIndex(m => addedIds.has(m.id));
  if (appendedAt > 0) {
    const originalPages = buildIntelligentPages(memories.slice(0, appendedAt));
    const appendedPages = buildIntelligentPages(memories.slice(appendedAt));
    return originalPages.concat(
      appendedPages.map((page, index) => ({
        ...page,
        pageNum: originalPages.length + index + 1
      }))
    );
  }

  const pages = [];
  let i = 0;
  const pageHeadings = [
    "Golden Beginnings", "Soft Moments", "Side by Side", "Little Details",
    "Warm Smiles", "Sunlit Memories", "Quiet Magic", "Together Always",
    "Sweet Scrapbook", "Captured Hearts", "Timeless Frames", "Forever Ours"
  ];
  let hIdx = 0;

  while (i < memories.length) {
    const rem = memories.length - i;
    const m0 = memories[i];
    const m1 = memories[i + 1];
    const m2 = memories[i + 2];
    const m3 = memories[i + 3];
    let take = 1;
    let layout = "hero";

    if (i === 0) {
      // Opening hero page for the very first memory
      take = 1; layout = "hero";
    } else if (rem >= 4 && m0.orient === "portrait" && m1.orient === "portrait" && m2.orient === "portrait" && m3.orient === "portrait" && pages.length % 3 === 2) {
      // Four-photograph Polaroid collage
      take = 4; layout = "four";
    } else if (rem >= 3 && m0.orient === "landscape" && m1.orient === "portrait" && m2.orient === "portrait") {
      // Creative mixed layout: 1 wide landscape + 2 portraits
      take = 3; layout = "mixed";
    } else if (rem >= 3 && m0.orient === "portrait" && m1.orient === "portrait" && m2.orient === "portrait" && pages.length % 2 === 1) {
      // Three-photograph scrapbook: 1 prominent + 2 supporting
      take = 3; layout = "three";
    } else if (rem >= 2 && m0.orient === "landscape" && m1.orient === "landscape") {
      // Two landscapes stacked vertically
      take = 2; layout = "two-v";
    } else if (rem >= 2 && m0.orient === "portrait" && m1.orient === "portrait") {
      // Two portraits side-by-side
      take = 2; layout = "two-h";
    } else if (rem >= 2 && ((m0.orient === "landscape" && m1.orient === "portrait") || (m0.orient === "portrait" && m1.orient === "landscape"))) {
      // Single hero when aspect ratios clash strongly, or 2-photo vertical
      if (m0.ratio > 1.65) { take = 1; layout = "hero"; }
      else { take = 2; layout = "two-v"; }
    } else {
      take = 1; layout = "hero";
    }

    pages.push({
      pageNum: pages.length + 1,
      heading: pageHeadings[hIdx++ % pageHeadings.length],
      layout,
      items: memories.slice(i, i + take)
    });
    i += take;
  }

  return pages;
}
