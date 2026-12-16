import {
  AlertTriangle,
  BedDouble,
  Check,
  ExternalLink,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { formatMXN } from '../lib/pricing';
import type { Accommodation, AirbnbSubRatings } from '../types/viaje';

const SUBRATING_ITEMS: ReadonlyArray<{
  key: keyof AirbnbSubRatings;
  label: string;
}> = [
  { key: 'limpieza', label: 'Limpieza' },
  { key: 'veracidad', label: 'Veracidad' },
  { key: 'llegada', label: 'Llegada' },
  { key: 'comunicacion', label: 'Comunicación' },
  { key: 'ubicacion', label: 'Ubicación' },
  { key: 'calidadPrecio', label: 'Calidad-precio' },
];

const WARN_THRESHOLD = 4.6;

interface StayCardProps {
  stay: Accommodation;
  price: number;
  nightsLabel: string;
  selected?: boolean;
  onSelect?: () => void;
  prioritizeImage?: boolean;
}

export function StayCard({
  stay,
  price,
  nightsLabel,
  selected = false,
  onSelect,
  prioritizeImage = false,
}: StayCardProps) {
  const isVerified = stay.accessibilityStatus === 'verified';
  const imgProps = prioritizeImage
    ? ({ fetchPriority: 'high' } as const)
    : ({ loading: 'lazy' as const });

  return (
    <article
      className={`stay-card${selected ? ' stay-card--selected' : ''}`}
    >
      <div className="stay-photo-wrap">
        <img
          src={stay.photo}
          alt={`${stay.name} en ${stay.zone}`}
          className="stay-photo"
          width={640}
          height={400}
          {...imgProps}
        />
        {stay.sandraApproved && (
          <span className="stay-badge-overlay">Aprobada por Sandra</span>
        )}
      </div>

      <div className="stay-body">
        <div>
          <h3 className="stay-title">{stay.name}</h3>
          <p className="stay-zone">{stay.zone}</p>
        </div>

        <div
          className={`access-seal access-seal--${stay.accessibilityStatus}`}
        >
          {isVerified ? (
            <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
          ) : (
            <AlertTriangle size={16} strokeWidth={2} aria-hidden="true" />
          )}
          <div>
            <strong>Nubia: {stay.accessibilityLabel}</strong>
            <div>{stay.accessibilityDetail}</div>
          </div>
        </div>

        <ul className="stay-details-list">
          <li>
            <BedDouble size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>
              {stay.beds} ({stay.bathrooms})
            </span>
          </li>
          <li>
            <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Calificación Airbnb: {stay.rating}</span>
          </li>
        </ul>

        {stay.subRatings ? (
          <div className="subratings-box" aria-label="Sub-calificaciones de huéspedes en Airbnb">
            <dl className="subratings-grid tabular">
              {SUBRATING_ITEMS.map(({ key, label }) => {
                const score = stay.subRatings![key];
                const isLow = score <= WARN_THRESHOLD;
                return (
                  <div
                    key={key}
                    className={`subrating-cell${isLow ? ' subrating-cell--warn' : ''}`}
                  >
                    <dt>{label}</dt>
                    <dd>
                      {isLow && (
                        <AlertTriangle
                          size={12}
                          strokeWidth={2.1}
                          aria-hidden="true"
                        />
                      )}
                      <span>{score.toFixed(1)}</span>
                      {isLow && (
                        <span className="sr-only"> (calificación baja)</span>
                      )}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>
        ) : (
          <p className="subratings-empty">Anuncio nuevo / sin desglose</p>
        )}

        {stay.availabilityNote && (
          <p className="stay-zone" style={{ fontSize: '0.82rem' }}>
            {stay.availabilityNote}
          </p>
        )}

        <div className="stay-footer">
          <div className="tabular">
            <span className="stay-price-main">{formatMXN(price)}</span>
            <span className="stay-price-pp">
              {formatMXN(Math.round(price / 5))} p/p ({nightsLabel})
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onSelect && (
              <button
                type="button"
                className={selected ? 'btn-compare' : 'btn-secondary'}
                style={{ minHeight: '36px', padding: '6px 12px', fontSize: '0.84rem' }}
                aria-pressed={selected}
                onClick={onSelect}
              >
                {selected && <Check size={14} strokeWidth={2.2} aria-hidden="true" />}
                <span>{selected ? 'Elegido' : 'Elegir'}</span>
              </button>
            )}
            <a
              href={stay.airbnbUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="stay-link"
              aria-label={`Abrir ${stay.name} en Airbnb (se abre en pestaña nueva)`}
            >
              <span>Airbnb</span>
              <ExternalLink size={14} strokeWidth={1.9} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
