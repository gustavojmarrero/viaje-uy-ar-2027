// Cuántos ARS da 1 MXN al precio de mercado de Bitso: MXN a dólares (ask) y dólares a ARS (bid). Sin comisión.
const reply = (body, status, cache) => Response.json(body, { status, headers: { 'Cache-Control': cache } });

export async function GET() {
  try {
    const r = await fetch('https://api.bitso.com/v3/ticker/', { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('Bitso respondió ' + r.status);
    const list = (await r.json())?.payload ?? [];
    const of = book => list.find(b => b.book === book);
    const rates = ['usd', 'usdt']
      .map(c => Number(of(c + '_ars')?.bid) / Number(of(c + '_mxn')?.ask))
      .filter(v => Number.isFinite(v) && v > 0);
    if (!rates.length) throw new Error('Bitso no trae los mercados de ARS y MXN');
    return reply({ market: Math.max(...rates), at: Date.now() }, 200, 'public, max-age=0, s-maxage=60');
  } catch (e) {
    console.error('cotizacion:', e.message);
    return reply({ error: 'sin_cotizacion' }, 502, 'no-store');
  }
}
