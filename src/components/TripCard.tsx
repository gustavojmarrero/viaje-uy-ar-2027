import { ArrowRight, Heart, Plane } from 'lucide-react';
import type { CostBreakdown } from '../lib/pricing';
import { formatMXN } from '../lib/pricing';
import type { TripOption } from '../types/viaje';

interface TripCardProps {
  trip: TripOption;
  cost: CostBreakdown;
  isFavorite: boolean;
  canAddFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpenDetail: (id: string) => void;
}

export function TripCard({
  trip,
  cost,
  isFavorite,
  canAddFavorite,
  onToggleFavorite,
  onOpenDetail,
}: TripCardProps) {
  const disableFav = !isFavorite && !canAddFavorite;

  return (
    <article
      className={`trip-card${isFavorite ? ' trip-card--fav' : ''}`}
      aria-label={`${trip.datesLabel}, ${trip.routeDirection}`}
    >
      <div>
        <div className="card-top">
          <div className="card-dates-block">
            <h3 className="card-dates tabular">{trip.datesLabel}</h3>
            <div className="card-meta-row">
              <span className="pill pill--neutral tabular">
                {trip.nights} noches
              </span>
              <span className="pill pill--neutral">{trip.originLabel}</span>
              <span
                className={`pill ${
                  trip.vueltas === 0 ? 'pill--ok' : 'pill--warn'
                }`}
              >
                {trip.vueltasLabel}
              </span>
              {trip.carnaval && (
                <span className="pill pill--warn">Carnaval 6–9 feb</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="fav-btn"
            aria-pressed={isFavorite}
            disabled={disableFav}
            aria-label={
              isFavorite
                ? `Quitar ${trip.datesLabel} de favoritos`
                : disableFav
                  ? 'Ya tienes 3 favoritos seleccionados'
                  : `Guardar ${trip.datesLabel} en favoritos para comparar`
            }
            title={
              disableFav
                ? 'Máximo 3 favoritos para comparar lado a lado'
                : isFavorite
                  ? 'Quitar de favoritos'
                  : 'Guardar en favoritos'
            }
            onClick={() => onToggleFavorite(trip.id)}
          >
            <Heart
              size={18}
              strokeWidth={1.85}
              fill={isFavorite ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
        </div>

        <div className="card-route">
          <p className="route-direction-label">{trip.routeDirection}</p>
          <div className="route-chain" aria-label="Orden de ciudades">
            <span className="route-node">{trip.originLabel}</span>
            {trip.stops.map((stop) => (
              <span
                key={stop.cityId}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  <span className="route-node">{stop.cityName}</span>{' '}
                  <span className="tabular">({stop.nights}n)</span>
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="card-aircraft">
          <Plane size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>
            <strong>{trip.aircraftBadge}</strong> — {trip.aircraftSummary}
          </span>
        </div>

        {trip.highlight && (
          <p className="card-highlight">{trip.highlight}</p>
        )}
      </div>

      <div>
        <div className="card-price-block">
          <div>
            <span className="price-pp-label">Por persona (estimado total)</span>
            <span className="price-pp-value tabular">
              {formatMXN(cost.perPerson)}
            </span>
          </div>
          <div className="price-total-block">
            <span className="price-total-label">Total 5 adultos</span>
            <span className="price-total-value tabular">
              {formatMXN(cost.total5)}
            </span>
          </div>
        </div>

        <p className="price-intl-note tabular">
          Vuelo internacional: {formatMXN(Math.round(cost.intl / 5))} p/p ({formatMXN(cost.intl)} los 5, c/maleta 23 kg)
        </p>

        {cost.hertzItems.length > 0 && (
          <p className="price-hertz-note tabular">
            Hertz incluido ({cost.hertzItems.map((i) => `${i.airportCode} ${i.days}d`).join(' + ')}):{' '}
            {formatMXN(cost.hertzTotal)} ({formatMXN(Math.round(cost.hertzTotal / 5))} p/p)
            {cost.vanDiscount > 0 ? ` · −${formatMXN(cost.vanDiscount)} van` : ''}
          </p>
        )}

        <button
          type="button"
          className="card-cta"
          onClick={() => onOpenDetail(trip.id)}
        >
          <span>Ver detalle e itinerario</span>
          <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
