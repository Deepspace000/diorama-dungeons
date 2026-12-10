// The Guide's card: a small sheet of parchment in a corner of the town page, with a contents list and pages to
// turn. What it says comes from src/guide.js. It is not one of the town's own cards (the "chosen" one): it stays
// open beside a shop or a Kit page, and is drawn last, over everything, with its buttons ahead of all the others.
//   g: { open, topic: a topic's id or null for the contents, page, dx, dy }   dx, dy: how far it has been dragged
// Buttons: guide:shut, guide:home, guide:go:<topic>, guide:page:<n>, and 'guidebody' for the parchment itself.
import { drawText, textWidth, wrapText } from './hud.js';
import { TOPICS, topicOf } from './guide.js';

const INK = '#3d2c22', SOFT = '#7a5a3a', FAINT = '#8a744e', NAME = '#7a2f1c', COIN = '#a8741a';
const QUIET = { fill: '#cbbd98', edge: '#8a744e', color: '#3d2c22', flat: true }, DIM = { fill: '#cfc3a4', edge: '#b9ab88', color: '#978a6c', flat: true };
const WIDE = 240, TALL = 222, LINE = 10;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// A topic as rows of lettering, each as wide as the card allows. keep: never the last row of a page.
function rowsOf(topic, width) {
  const rows = [], gap = (h) => { if (rows.length && !rows[rows.length - 1].gap) rows.push({ gap: true, h }); };
  let b = 0;                                                // which block a row belongs to: a heading and the entry after it are one block
  for (const e of topic.build()) {
    const from = rows.length;
    if (e.h) { gap(6); rows.push({ kind: 'h', text: e.h, h: 13, keep: true }); }
    else if (e.t) { for (const text of wrapText(e.t, width)) rows.push({ kind: 't', text, h: LINE }); gap(4); }
    else {
      const cost = e.c ? (/\d/.test(e.c) ? `● ${e.c}` : e.c) : '', names = wrapText(e.n, width - (cost ? textWidth(cost) + 8 : 0));
      names.forEach((text, i) => rows.push({ kind: 'n', text, cost: i ? '' : cost, h: LINE, keep: true }));
      for (const text of wrapText(e.d, width - 6)) rows.push({ kind: 'd', text, h: LINE });
      gap(3);
    }
    for (let i = from; i < rows.length; i++) rows[i].b = b;
    if (!e.h) b++;
  }
  return rows;
}
// The rows shared out over pages of a given height. Worked out once for each topic and size.
const laid = new Map();
export function pagesOf(topic, width, room) {
  const key = `${topic.id}:${width}:${room}`; if (laid.has(key)) return laid.get(key);
  const rows = rowsOf(topic, width), pages = [[]]; let used = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; let page = pages[pages.length - 1];
    if (r.gap) { if (page.length) { page.push(r); used += r.h; } continue; }
    let need = r.h; for (let j = i; rows[j] && rows[j].keep && rows[j + 1]; j++) need += rows[j + 1].h;      // a heading, or a thing's name, takes the row after it along
    if (!rows[i - 1] || rows[i - 1].b !== r.b) { let whole = 0; for (let j = i; rows[j] && rows[j].b === r.b; j++) if (!rows[j].gap) whole += rows[j].h; if (whole <= room * 0.6) need = whole; }      // a short block is never split over two pages
    if (used + need > room && page.length) { pages.push(page = []); used = 0; }
    page.push(r); used += r.h;
  }
  for (const page of pages) while (page.length && page[page.length - 1].gap) page.pop();
  laid.set(key, pages); return pages;
}

export function drawGuide(hud, g, W, H) {
  const c = hud.ctx, w = Math.min(WIDE, W - 12), h = Math.min(TALL, H - 16), x0 = W - w - 8, y0 = 26;
  const x = clamp(x0 + Math.round(g.dx || 0), 4, W - w - 4), y = clamp(y0 + Math.round(g.dy || 0), 8, Math.max(8, H - h - 6)); g.dx = x - x0; g.dy = y - y0;      // it cannot be dragged off the window
  const others = hud.buttons, box = hud.dialog; hud.buttons = [];
  hud.panel(x, y, w, h); hud.dialog = box; hud.cross('guide:shut', x + w, y);
  const topic = g.topic ? topicOf(g.topic) : null, left = x + 12, width = w - 24, foot = y + h - 20;
  if (!topic) {
    drawText(c, 'Guide', left, y + 9, INK, 2, false);
    drawText(c, 'What do you want to read about?', left, y + 30, SOFT, 1, false);
    const half = Math.ceil(TOPICS.length / 2), cw = Math.min(width - 60, Math.max(...TOPICS.slice(0, half).map((T) => textWidth(T.name))) + 16);      // the left column is as wide as its longest name
    TOPICS.forEach((T, i) => {
      const bx = left + (i < half ? 0 : cw), bw = (i < half ? cw : width - cw) - 2, by = y + 46 + (i % half) * 15, hot = hud.mouse.x >= bx - 3 && hud.mouse.x < bx - 3 + bw && hud.mouse.y >= by - 4 && hud.mouse.y < by + 11;
      if (hot) { c.fillStyle = '#d6c8a6'; c.fillRect(bx - 3, by - 3, bw, 13); }
      c.fillStyle = hot ? NAME : FAINT; c.fillRect(bx, by + 2, 3, 3);
      drawText(c, T.name, bx + 7, by, hot ? NAME : INK, 1, false);
      hud.buttons.push({ id: `guide:go:${T.id}`, x: bx - 3, y: by - 4, w: bw, h: 15 });
    });
    const tip = wrapText('Drag this card by its paper. It stays open while you play.', width); tip.forEach((line, i) => drawText(c, line, left, y + h - 12 - (tip.length - i) * LINE, FAINT, 1, false));
  } else {
    const big = textWidth(topic.name, 2) <= width - 6; drawText(c, topic.name, left, y + (big ? 9 : 12), INK, big ? 2 : 1, false);
    c.fillStyle = '#b9a67e'; c.fillRect(left, y + 27, width, 1);
    const top = y + 33, pages = pagesOf(topic, width, foot - 4 - top), page = clamp(g.page || 0, 0, pages.length - 1); g.page = page;
    let ty = top;
    for (const r of pages[page]) {
      if (r.kind === 'h') { drawText(c, r.text, left, ty + 1, COIN, 1, false); c.fillStyle = '#d6c8a6'; c.fillRect(left, ty + 10, width, 1); }
      else if (r.kind === 't') drawText(c, r.text, left, ty, INK, 1, false);
      else if (r.kind === 'n') { drawText(c, r.text, left, ty, NAME, 1, false); if (r.cost) drawText(c, r.cost, left + width - textWidth(r.cost), ty, COIN, 1, false); }
      else if (r.kind === 'd') drawText(c, r.text, left + 6, ty, SOFT, 1, false);
      ty += r.h;
    }
    let bx = left; bx += hud.button('guide:home', 'Contents', bx, foot, QUIET) + 8;
    if (pages.length > 1) {
      const count = `${page + 1} of ${pages.length}`, mw = textWidth('More') + 8, bw = textWidth('Back') + 8; bx = left + width - mw - bw - textWidth(count) - 12;
      bx += hud.button(`guide:page:${Math.max(0, page - 1)}`, 'Back', bx, foot, page ? QUIET : DIM) + 6; drawText(c, count, bx, foot + 3, SOFT, 1, false); bx += textWidth(count) + 6;
      hud.button(`guide:page:${Math.min(pages.length - 1, page + 1)}`, 'More', bx, foot, page < pages.length - 1 ? QUIET : DIM);
    }
  }
  hud.buttons = [...hud.buttons, { id: 'guidebody', x: x - 2, y: y - 2, w: w + 4, h: h + 4 }, ...others];      // its own buttons first: nothing under the card is pressed through it
}
// How many pages a topic has at the card's usual size (for the tests).
export const guidePages = (id, W = 534, H = 301) => { const w = Math.min(WIDE, W - 12), h = Math.min(TALL, H - 16); return pagesOf(topicOf(id), w - 24, h - 20 - 4 - 33).length; };
export const guideTopics = () => TOPICS.map((T) => T.id);
