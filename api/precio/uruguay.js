// Datos para pasar pesos uruguayos a mexicanos.
// mid: UYU por 1 MXN de mercado, base de lo que cobra una tarjeta (open.er-api.com, diario)
// usd: dólares por 1 MXN de mercado. compra: UYU que da el BROU por 1 dólar en billete (uy.dolarapi.com)
const reply = (body, status, cache) => Response.json(body, { status, headers: { 'Cache-Control': cache } });
const get = async url => {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`${new URL(url).host} respondió ${r.status}`);
  return r.json();
};
const between = (v, a, b) => (Number.isFinite(v) && v > a && v < b ? v : null);

export async function GET() {
  const [er, uy] = await Promise.allSettled([get('https://open.er-api.com/v6/latest/MXN'), get('https://uy.dolarapi.com/v1/cotizaciones')]);
  for (const r of [er, uy]) if (r.status === 'rejected') console.error('uruguay:', r.reason?.message);
  const mid = between(er.value?.rates?.UYU, 0.5, 10), usd = between(er.value?.rates?.USD, 0.01, 0.2);
  const list = Array.isArray(uy.value) ? uy.value : [];
  const compra = between(list.find(m => m.moneda === 'USD')?.compra, 10, 200);
  if (!mid || !usd) return reply({ error: 'sin_cotizacion' }, 502, 'no-store');
  return reply({ mid, usd, compra, at: Date.now() }, 200, compra ? 'public, max-age=0, s-maxage=900' : 'no-store');
}
