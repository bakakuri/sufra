// A shared Peera link (/s/post-123, /s/user-<id>, /s/film-5 …): link previews in Messenger, Facebook, Viber and
// the like read this page's title, words and picture; a person is sent on to the page in the site at once.
const SUPA_URL = 'https://iasospzhhdedpilykpiu.supabase.co';
const SUPA_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlhc29zcHpoaGRlZHBpbHlrcGl1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMzk3NzIsImV4cCI6MjEwNzkxNTc3Mn0.iHnk-s1ePtNWJrn0Md3svxbNa2vhUTATNxuS3VPUfhI'; // the public (anon) key, the same one the site uses
const KINDS = new Set(['post', 'user', 'group', 'pagev', 'film', 'event', 'job', 'place', 'helpreq', 'ride']);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.slug) || '').slice(0, 60);
  const m = slug.match(/^([a-z]+)-([0-9a-zA-Z_-]{1,40})$/);
  const target = m ? '/#' + slug : '/';
  let card = null;
  if (m && KINDS.has(m[1])) {
    try {
      const r = await fetch(SUPA_URL + '/rest/v1/rpc/share_card', {
        method: 'POST',
        headers: { apikey: SUPA_KEY, authorization: 'Bearer ' + SUPA_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ p_kind: m[1], p_id: m[2] }),
      });
      if (r.ok) card = await r.json();
    } catch (e) { /* the plain card below */ }
  }
  const title = (card && card.title) || 'Peera · კლასელები, კურსელები, მეგობრები';
  const text = (card && card.text) || 'კლასელები, კურსელები და მეგობრები ერთ ადგილას.';
  const image = (card && /^https:\/\//.test(card.image || '') && card.image) || 'https://www.peera.my/icons/og.png';
  const url = 'https://www.peera.my/s/' + (m ? slug : '');
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, s-maxage=600, stale-while-revalidate=86400');
  res.status(200).send('<!doctype html><html lang="ka"><head><meta charset="utf-8">'
    + '<title>' + esc(title) + '</title>'
    + '<meta name="description" content="' + esc(text) + '">'
    + '<meta property="og:type" content="website"><meta property="og:site_name" content="Peera">'
    + '<meta property="og:title" content="' + esc(title) + '"><meta property="og:description" content="' + esc(text) + '">'
    + '<meta property="og:image" content="' + esc(image) + '"><meta property="og:url" content="' + esc(url) + '">'
    + '<meta name="twitter:card" content="summary_large_image">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta http-equiv="refresh" content="0;url=' + esc(target) + '">'
    + '<link rel="icon" href="/icons/favicon-48.png"></head>'
    + '<body style="font-family:system-ui,sans-serif;background:#0b0f17;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0">'
    + '<a href="' + esc(target) + '" style="color:#a5b4fc">' + esc(title) + '</a>'
    + '<script>location.replace(' + JSON.stringify(target) + ')</script></body></html>');
};
