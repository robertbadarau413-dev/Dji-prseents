// Buildurile salvate: în contul Claude când atelierul e deschis din link, altfel pe calculatorul acesta.
const KEY = 'atelier-fpv-saves', read = () => { try { const x = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(x) ? x : []; } catch { return []; } };
let list = read(), col = null, tell = () => {}, where = 'local';
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* fără memorie locală */ } };
const sort = () => list.sort((a, b) => b.at - a.at), clean = (x) => ({ name: String(x.name).slice(0, 40), b: x.b, q: x.q, c: x.c || {}, at: x.at });
export const saves = () => list;
export const savedIn = () => where;
export function put(x) { list = list.filter((y) => y.id !== x.id); list.push({ ...x, sent: false }); sort(); keep(); tell(); send(x.id); }
export function del(id) { list = list.filter((y) => y.id !== id); keep(); tell(); col?.doc(id).delete().catch(console.warn); }
async function send(id) {
  const x = list.find((y) => y.id === id); if (!col || !x) return;
  try { await col.doc(id).set(clean(x)); const y = list.find((z) => z.id === id); if (y && y.at === x.at) { y.sent = true; keep(); } } catch (err) { console.warn(err); }
}
/** ok(x): verifică un build venit din afară. change(): se cheamă la orice schimbare a listei. */
export async function connect(ok, change) {
  tell = change; list = list.filter((x) => x?.id && ok(x)); sort(); change();
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; col = db.collection(`data/users/${id}`); where = 'cont';
    for (const x of list) if (!x.sent) send(x.id);
    col.onSnapshot((snap) => {
      if (snap.metadata?.fromCache && snap.empty) return;
      const got = snap.docs.map((d) => ({ ...structuredClone(d.data()), id: d.id, sent: true })).filter(ok), ids = new Set(got.map((x) => x.id));
      list = got.concat(list.filter((x) => !x.sent && !ids.has(x.id))); sort(); keep(); tell();
    }, (err) => { console.warn(err); where = 'local'; tell(); }); change();
  } catch (err) { console.warn(err); }
}
