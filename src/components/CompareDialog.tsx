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
            Mismos criterios de equipaje (23 kg por persona) y extras seleccionados.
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

                  <div className="tabular">
                    <span className="metric-label">Por persona</span>
                    <span className="metric-big">{formatMXN(cost.perPerson)}</span>
                    <span className="metric-sub">
                      Total 5 adultos: <strong>{formatMXN(cost.total5)}</strong>
                      {diff > 0
                        ? ` (+${formatMXN(diff)} vs la menor)`
                        : ' (menor total de tus favoritas)'}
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
                        {formatMXN(cost.mdzInternal + cost.mvdCrossing)} ({cost.mdzOptionName} + {cost.mvdOptionName})
                      </dd>
                    </div>

                    <div className="compare-row">
                      <dt>Alojamientos elegidos ({trip.nights} noches)</dt>
                      <dd className="tabular">
                        {formatMXN(cost.staysTotal)} —{' '}
                        {trip.stops
                          .map((s) => `${s.cityName}: ${cost.staysByCity[s.cityId].stay.name}`)
                          .join('; ')}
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
                          {cost.vanDiscount > 0
                            ? ` · −${formatMXN(cost.vanDiscount)} van`
                            : ''}
                        </dd>
                      </div>
                    )}

                    <div className="compare-row">
                      <dt>Carnaval (6–9 feb)</dt>
                      <dd>{trip.carnavalNote}</dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ marginTop: 'auto', width: '100%' }}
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
