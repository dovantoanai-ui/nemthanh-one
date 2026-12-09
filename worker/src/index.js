// NemThanh One — Worker: phục vụ app tĩnh + chuyển /api sang Apps Script mới.
const DOC_LAI_DUOC = new Set(['ping', 'ds_dang_nhap', 'toi', 'bang', 'hom_nay', 'dm_doc']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api') {
      if (request.method !== 'POST') return json(405, { ok: false, loi: 'Chỉ POST' });
      const body = await request.text();
      if (body.length > 200000) return json(413, { ok: false, loi: 'Yêu cầu quá lớn' });
      let loai = '';
      try { loai = JSON.parse(body).loai || ''; } catch (e) { return json(400, { ok: false, loi: 'JSON sai' }); }
      const lanToiDa = DOC_LAI_DUOC.has(loai) ? 3 : 1;
      let loiCuoi = '';
      for (let lan = 1; lan <= lanToiDa; lan++) {
        try {
          const r = await fetch(env.GAS_URL, { method: 'POST', redirect: 'follow', body, headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
          const t = await r.text();
          if (r.ok && t.trim().startsWith('{')) return new Response(t, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
          loiCuoi = 'HTTP ' + r.status;
        } catch (e) { loiCuoi = String(e); }
        if (lan < lanToiDa) await new Promise((ok) => setTimeout(ok, 400 * lan));
      }
      return json(502, { ok: false, loi: 'Máy chủ dữ liệu không trả lời (' + loiCuoi + '). Thử lại sau ít phút.' });
    }
    const res = await env.ASSETS.fetch(request);
    const h = new Headers(res.headers);
    h.set('X-Frame-Options', 'DENY');
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Referrer-Policy', 'same-origin');
    if (/\.(html)$|\/$/.test(url.pathname) || !/\.\w+$/.test(url.pathname)) h.set('Cache-Control', 'no-cache');
    return new Response(res.body, { status: res.status, headers: h });
  }
};

function json(status, o) {
  return new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
