import { ArrowRight, Trash2, X } from 'lucide-react';
import {
  computeTripCost,
  formatMXN,
  type ExtraToggles,
  type TripOverrides,
} from '../lib/pricing';
import { useModalDialog } from '../lib/useDialog';
import type { TripOption, ViajeData } from '../types/viaje';

interface CompareDialogProps {
  open: boolean;
  trips: TripOption[];
  data: ViajeData;
  toggles: ExtraToggles;
  overridesMap: Record<string, TripOverrides>;
  onClose: () => void;
  onRemoveFavorite: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export function CompareDialog({
  open,
  trips,
  data,
  toggles,
  overridesMap,
  onClose,
  onRemoveFavorite,
  onOpenDetail,
}: CompareDialogProps) {
  const dialogRef = useModalDialog(open, onClose);

  const costs = trips.map((trip) => ({
    trip,
    cost: computeTripCost(trip, data, toggles, overridesMap[trip.id]),
  }));

  const lowestTotal =
    costs.length > 0 ? Math.min(...costs.map((c) => c.cost.total5)) : 0;

  return (
    <dialog
      ref={dialogRef}
      className="compare-dialog"
      aria-labelledby="compare-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <header className="dialog-head">
        <div>
          <h1 id="compare-dialog-title" className="dialog-title">
            Comparación lado a lado ({trips.length} opciones)
          </h1>
          <p className="dialog-subtitle">
            Gastos totales completos para 5 adultos y por persona (vuelos, internos, hospedaje elegido o predeterminado, traslados, seguro y Hertz si está activo).
          </p>
        </div>
        <button
          type="button"
          className="close-btn"
          aria-label="Cerrar comparación"
          autoFocus
          onClick={onClose}
        >
          <X size={20} strokeWidth={1.85} aria-hidden="true" />
        </button>
      </header>

      <div className="dialog-body">
        {costs.length < 2 ? (
          <div className="empty-state">
            <h3>Elige al menos 2 favoritos para comparar</h3>
            <p>
              Toca el corazón en dos o tres tarjetas de viaje y vuelve a abrir esta vista.
            </p>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Volver a las opciones
            </button>
          </div>
        ) : (
          <div className="compare-columns">
            {costs.map(({ trip, cost }) => {
              const diff = cost.total5 - lowestTotal;
              return (
                <article key={trip.id} className="compare-col">
                  <div className="compare-col-head">
                    <div>
                      <h2 className="compare-col-title tabular">
                        {trip.datesLabel}
                      </h2>
                      <div className="card-meta-row">
                        <span className="pill pill--neutral tabular">
                          {trip.nights} noches
                        </span>
                        <span
                          className={`pill ${
                            trip.vueltas === 0 ? 'pill--ok' : 'pill--warn'
                          }`}
                        >
                          {trip.vueltasLabel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="close-btn"
                      style={{ width: '34px', height: '34px' }}
                      aria-label={`Quitar ${trip.datesLabel} de la comparación`}
                      onClick={() => onRemoveFavorite(trip.id)}
                    >
                      <Trash2 size={15} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </div>

                  <div className="compare-total-head tabular">
                    <div>
                      <span className="metric-label">Gasto total · 5 adultos</span>
                      <span className="metric-big">{formatMXN(cost.total5)}</span>
                    </div>
                    <div>
                      <span className="metric-label">Por persona</span>
                      <span className="compare-pp-value">
                        {formatMXN(cost.perPerson)} p/p
                      </span>
                    </div>
                    <span className="metric-sub compare-diff-line">
                      {diff > 0
                        ? `+${formatMXN(diff)} vs la menor de tus favoritas`
                        : 'Menor gasto total de tus favoritas'}
                    </span>
                  </div>

                  <dl className="compare-rows">
                    <div className="compare-row">
                      <dt>Dirección y salida</dt>
                      <dd>
                        {trip.routeDirection} ({trip.originLabel})
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Avión y comodidad</dt>
                      <dd>{trip.aircraftSummary}</dd>
                    </div>

                    <div className="compare-row">
                      <dt>Vuelo internacional (los 5 / p/p)</dt>
                      <dd className="tabular">
                        {formatMXN(cost.intl)} ({formatMXN(Math.round(cost.intl / 5))} p/p)
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Internos AEP y cruce MVD</dt>
                      <dd className="tabular">
                        {formatMXN(cost.mdzInternal + cost.mvdCrossing)} ({formatMXN(Math.round((cost.mdzInternal + cost.mvdCrossing) / 5))} p/p) — {cost.mdzOptionName} + {cost.mvdOptionName}
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Hospedaje ({trip.nights} noches, 3 ciudades)</dt>
                      <dd className="tabular">
                        {formatMXN(cost.staysTotal)} ({formatMXN(Math.round(cost.staysTotal / 5))} p/p) —{' '}
                        {trip.stops
                          .map((s) => `${s.cityName}: ${cost.staysByCity[s.cityId].stay.name}`)
                          .join('; ')}
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Posicionamiento en México</dt>
                      <dd className="tabular">
                        {cost.mxPositioning > 0
                          ? `${formatMXN(cost.mxPositioning)} (${formatMXN(Math.round(cost.mxPositioning / 5))} p/p prom.) — ${trip.mxPositioningLabel}`
                          : 'Excluido en los filtros'}
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Van privada y traslados locales</dt>
                      <dd className="tabular">
                        {cost.vanBase > 0
                          ? `${formatMXN(cost.van)} (${formatMXN(Math.round(cost.van / 5))} p/p)${cost.vanDiscount > 0 ? ` · incluye −${formatMXN(cost.vanDiscount)} por Hertz` : ''}`
                          : 'Excluida en los filtros'}
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Seguro médico internacional (5)</dt>
                      <dd className="tabular">
                        {cost.insurance > 0
                          ? `${formatMXN(cost.insurance)} (${formatMXN(Math.round(cost.insurance / 5))} p/p)`
                          : 'Excluido en los filtros'}
                      </dd>
                    </div>

                    {cost.hertzItems.length > 0 && (
                      <div className="compare-row">
                        <dt>Renta de auto (Hertz)</dt>
                        <dd className="tabular">
                          {formatMXN(cost.hertzTotal)} ({formatMXN(Math.round(cost.hertzTotal / 5))} p/p) —{' '}
                          {cost.hertzItems
                            .map((i) => `${i.cityName} ${i.days}d (${i.shortLabel})`)
                            .join(', ')}
                        </dd>
                      </div>
                    )}

                    <div className="compare-row">
                      <dt>Carnaval (6–9 feb)</dt>
                      <dd>{trip.carnavalNote}</dd>
                    </div>
                  </dl>

                  <div className="compare-total-foot tabular">
                    <span className="compare-total-foot-label">
                      Gasto total completo
                    </span>
                    <span className="compare-total-foot-values">
                      <strong>{formatMXN(cost.total5)}</strong> ({formatMXN(cost.perPerson)} p/p)
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ width: '100%' }}
                    onClick={() => {
                      onClose();
                      onOpenDetail(trip.id);
                    }}
                  >
                    <span>Abrir detalle completo</span>
                    <ArrowRight size={15} strokeWidth={1.9} aria-hidden="true" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
