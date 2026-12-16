import { useId, useState } from 'react';
import { ExternalLink, Heart, X } from 'lucide-react';
import {
  computeHertzDestinationCost,
  computeTripCost,
  formatMXN,
  getStayPrice,
  getTripCityNights,
  type ExtraToggles,
  type TripOverrides,
} from '../lib/pricing';
import { useModalDialog } from '../lib/useDialog';
import type {
  CityId,
  HertzMzaTier,
  TripOption,
  ViajeData,
} from '../types/viaje';
import { StayCard } from './StayCard';

interface TripDetailDialogProps {
  trip: TripOption | null;
  data: ViajeData;
  toggles: ExtraToggles;
  overrides?: TripOverrides;
  isFavorite: boolean;
  canAddFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onChangeToggles: (next: ExtraToggles) => void;
  onUpdateOverride: (tripId: string, patch: Partial<TripOverrides>) => void;
  onUpdateStay: (tripId: string, cityId: CityId, stayId: string) => void;
}

type DetailTab = 'costos' | 'itinerario' | 'alojamientos' | 'aviones';

export function TripDetailDialog({
  trip,
  data,
  toggles,
  overrides,
  isFavorite,
  canAddFavorite,
  onClose,
  onToggleFavorite,
  onChangeToggles,
  onUpdateOverride,
  onUpdateStay,
}: TripDetailDialogProps) {
  const [tab, setTab] = useState<DetailTab>('costos');
  const [stayCity, setStayCity] = useState<CityId>('mza');
  const idPrefix = useId();
  const dialogRef = useModalDialog(trip !== null, onClose);

  const cost = trip ? computeTripCost(trip, data, toggles, overrides) : null;
  const activeMdzId =
    overrides?.mdzTransportId ?? trip?.defaultMdzTransport ?? 'ar_manana';
  const activeMvdId =
    overrides?.mvdTransportId ?? trip?.defaultMvdTransport ?? 'ar_aep';
  const useIntlExtra = Boolean(overrides?.useIntlExtra);
  const disableFav = !isFavorite && !canAddFavorite;

  const currentStopForCity = trip?.stops.find((s) => s.cityId === stayCity);

  return (
    <dialog
      ref={dialogRef}
      className="sheet-dialog"
      aria-labelledby="detail-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {trip && cost && (
        <>
          <header className="dialog-head">
            <div>
              <h1 id="detail-dialog-title" className="dialog-title">
                {trip.datesLabel} ({trip.nights} noches)
              </h1>
              <p className="dialog-subtitle">
                {trip.routeDirection} — Salida desde {trip.originLabel}
              </p>
            </div>
            <div className="dialog-head-actions">
              <button
                type="button"
                className="fav-btn"
                aria-pressed={isFavorite}
                disabled={disableFav}
                aria-label={
                  isFavorite
                    ? 'Quitar de favoritos'
                    : 'Guardar en favoritos para comparar'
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
              <button
                type="button"
                className="close-btn"
                aria-label="Cerrar detalle"
                autoFocus
                onClick={onClose}
              >
                <X size={20} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>
          </header>

          <nav className="dialog-tabs" role="tablist" aria-label="Secciones del viaje">
            {(
              [
                ['costos', 'Costos y traslados'],
                ['itinerario', 'Itinerario día a día'],
                ['alojamientos', 'Alojamientos'],
                ['aviones', 'Comodidad de aviones'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                className="dialog-tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="dialog-body">
            <div className="detail-hero-totals tabular">
              <div>
                <span className="metric-label">Por persona (estimado total)</span>
                <span className="metric-big">{formatMXN(cost.perPerson)}</span>
                <span className="metric-sub">Con maleta documentada 23 kg</span>
              </div>
              <div>
                <span className="metric-label">Total para los 5 adultos</span>
                <span className="metric-big">{formatMXN(cost.total5)}</span>
                <span className="metric-sub">
                  Vuelos, internos AEP y {trip.nights} noches de hospedaje
                </span>
              </div>
            </div>

            {tab === 'costos' && (
              <div>
                <section className="detail-block">
                  <h2 className="detail-heading">Desglose completo en MXN</h2>
                  <ul className="breakdown-list tabular">
                    <li className="breakdown-item">
                      <div>
                        <span className="breakdown-title">
                          Vuelo internacional ({trip.originLabel})
                        </span>
                        <span className="breakdown-desc">
                          {trip.aircraftSummary}
                        </span>
                        {trip.intlAltNote && (
                          <span className="breakdown-desc">{trip.intlAltNote}</span>
                        )}
                      </div>
                      <div className="breakdown-amounts">
                        <span className="breakdown-total">
                          {formatMXN(cost.intl)}
                        </span>
                        <span className="breakdown-pp">
                          {formatMXN(Math.round(cost.intl / 5))} p/p
                        </span>
                      </div>
                    </li>

                    <li className="breakdown-item">
                      <div>
                        <span className="breakdown-title">
                          Vuelo interno AEP ↔ Mendoza (redondo)
                        </span>
                        <span className="breakdown-desc">
                          {cost.mdzOptionName} — solo Aeroparque (AEP), nunca Ezeiza
                        </span>
                      </div>
                      <div className="breakdown-amounts">
                        <span className="breakdown-total">
                          {formatMXN(cost.mdzInternal)}
                        </span>
                        <span className="breakdown-pp">
                          {formatMXN(Math.round(cost.mdzInternal / 5))} p/p
                        </span>
                      </div>
                    </li>

                    <li className="breakdown-item">
                      <div>
                        <span className="breakdown-title">
                          Cruce Río de la Plata ({cost.mvdCrossingLegs === 1 ? '1 tramo, 0 vueltas' : '2 tramos ida y vuelta'})
                        </span>
                        <span className="breakdown-desc">{cost.mvdOptionName}</span>
                      </div>
                      <div className="breakdown-amounts">
                        <span className="breakdown-total">
                          {formatMXN(cost.mvdCrossing)}
                        </span>
                        <span className="breakdown-pp">
                          {formatMXN(Math.round(cost.mvdCrossing / 5))} p/p
                        </span>
                      </div>
                    </li>

                    {trip.stops.map((stop) => {
                      const entry = cost.staysByCity[stop.cityId];
                      return (
                        <li key={stop.cityId} className="breakdown-item">
                          <div>
                            <span className="breakdown-title">
                              {stop.cityName} ({stop.nights} noches, {stop.dates})
                            </span>
                            <span className="breakdown-desc">
                              {entry.stay.name} — {entry.stay.accessibilityLabel}
                            </span>
                          </div>
                          <div className="breakdown-amounts">
                            <span className="breakdown-total">
                              {formatMXN(entry.price)}
                            </span>
                            <span className="breakdown-pp">
                              {formatMXN(Math.round(entry.price / 5))} p/p
                            </span>
                          </div>
                        </li>
                      );
                    })}

                    {toggles.includeMxPositioning && (
                      <li className="breakdown-item">
                        <div>
                          <span className="breakdown-title">
                            Posicionamiento en México
                          </span>
                          <span className="breakdown-desc">
                            {trip.mxPositioningLabel}
                          </span>
                        </div>
                        <div className="breakdown-amounts">
                          <span className="breakdown-total">
                            {formatMXN(cost.mxPositioning)}
                          </span>
                          <span className="breakdown-pp">
                            {formatMXN(Math.round(cost.mxPositioning / 5))} p/p prom.
                          </span>
                        </div>
                      </li>
                    )}

                    {toggles.includeVan && (
                      <li className="breakdown-item">
                        <div>
                          <span className="breakdown-title">
                            Van privada local (aeropuertos y puerto)
                          </span>
                          <span className="breakdown-desc">
                            {cost.vanDiscount > 0
                              ? `Base ${formatMXN(cost.vanBase)} menos ${formatMXN(cost.vanDiscount)} por traslados de aeropuerto cubiertos con Hertz`
                              : 'Traslados grupales para 5 adultos con 5 maletas grandes'}
                          </span>
                        </div>
                        <div className="breakdown-amounts">
                          <span className="breakdown-total">
                            {formatMXN(cost.van)}
                          </span>
                          <span className="breakdown-pp">
                            {formatMXN(Math.round(cost.van / 5))} p/p
                          </span>
                        </div>
                      </li>
                    )}

                    {cost.hertzItems.map((item) => (
                      <li
                        key={`hertz-${item.cityId}`}
                        className="breakdown-item"
                      >
                        <div>
                          <span className="breakdown-title">
                            Hertz {item.cityName} ({item.airportCode}) · {item.days} días
                          </span>
                          <span className="breakdown-desc">
                            {item.optionLabel} — renta {formatMXN(item.rentalMxn)} + gasolina/peajes o cochera {formatMXN(item.extrasMxn)}
                          </span>
                        </div>
                        <div className="breakdown-amounts">
                          <span className="breakdown-total">
                            {formatMXN(item.total5)}
                          </span>
                          <span className="breakdown-pp">
                            {formatMXN(item.perPerson)} p/p
                          </span>
                        </div>
                      </li>
                    ))}

                    {toggles.includeInsurance && (
                      <li className="breakdown-item">
                        <div>
                          <span className="breakdown-title">
                            Seguro médico internacional (5 adultos)
                          </span>
                          <span className="breakdown-desc">
                            Cobertura médica en Argentina y Uruguay
                          </span>
                        </div>
                        <div className="breakdown-amounts">
                          <span className="breakdown-total">
                            {formatMXN(cost.insurance)}
                          </span>
                          <span className="breakdown-pp">
                            {formatMXN(Math.round(cost.insurance / 5))} p/p
                          </span>
                        </div>
                      </li>
                    )}
                  </ul>
                </section>

                {trip.intlExtraOption && (
                  <section className="detail-block">
                    <h2 className="detail-heading">Comodidad en cabina</h2>
                    <label
                      className={`option-row${useIntlExtra ? ' option-row--active' : ''}`}
                    >
                      <span className="option-left">
                        <input
                          type="checkbox"
                          checked={useIntlExtra}
                          onChange={(e) =>
                            onUpdateOverride(trip.id, {
                              useIntlExtra: e.target.checked,
                            })
                          }
                        />
                        <span>
                          <span className="option-name">
                            {trip.intlExtraOption.label}
                          </span>
                          <span className="option-meta">
                            {trip.intlExtraOption.note}
                          </span>
                        </span>
                      </span>
                      <span className="option-price tabular">
                        +{formatMXN(trip.intlExtraOption.deltaTotal)}
                      </span>
                    </label>
                  </section>
                )}

                <section className="detail-block">
                  <h2 className="detail-heading">
                    Vuelo interno AEP ↔ Mendoza (solo Aeroparque)
                  </h2>
                  <div className="option-list">
                    {data.internalTransport.aepMdz.map((opt) => {
                      const active = opt.id === activeMdzId;
                      return (
                        <label
                          key={opt.id}
                          className={`option-row${active ? ' option-row--active' : ''}`}
                        >
                          <span className="option-left">
                            <input
                              type="radio"
                              name={`mdz-${trip.id}`}
                              checked={active}
                              onChange={() =>
                                onUpdateOverride(trip.id, {
                                  mdzTransportId: opt.id,
                                })
                              }
                            />
                            <span>
                              <span className="option-name">{opt.name}</span>
                              <span className="option-meta">{opt.detail}</span>
                            </span>
                          </span>
                          <span className="option-price tabular">
                            {formatMXN(opt.total5)}
                            <span className="breakdown-pp">
                              {formatMXN(Math.round(opt.total5 / 5))} p/p
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>

                <section className="detail-block">
                  <h2 className="detail-heading">
                    Cruce Montevideo ↔ Buenos Aires ({trip.mvdCrossingLegs === 1 ? '1 tramo' : 'ida y vuelta'})
                  </h2>
                  <div className="option-list">
                    {data.internalTransport.mvdAep.map((opt) => {
                      const active = opt.id === activeMvdId;
                      const legTotal = opt.total5 * trip.mvdCrossingLegs;
                      return (
                        <label
                          key={opt.id}
                          className={`option-row${active ? ' option-row--active' : ''}`}
                        >
                          <span className="option-left">
                            <input
                              type="radio"
                              name={`mvd-${trip.id}`}
                              checked={active}
                              onChange={() =>
                                onUpdateOverride(trip.id, {
                                  mvdTransportId: opt.id,
                                })
                              }
                            />
                            <span>
                              <span className="option-name">{opt.name}</span>
                              <span className="option-meta">
                                {opt.duration} — {opt.detail}
                              </span>
                            </span>
                          </span>
                          <span className="option-price tabular">
                            {formatMXN(legTotal)}
                            <span className="breakdown-pp">
                              {formatMXN(Math.round(legTotal / 5))} p/p
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>

                <section className="detail-block">
                  <h2 className="detail-heading">Gastos adicionales opcionales</h2>
                  <div className="option-list">
                    <label
                      className={`option-row${toggles.includeMxPositioning ? ' option-row--active' : ''}`}
                    >
                      <span className="option-left">
                        <input
                          type="checkbox"
                          checked={toggles.includeMxPositioning}
                          onChange={(e) =>
                            onChangeToggles({
                              ...toggles,
                              includeMxPositioning: e.target.checked,
                            })
                          }
                        />
                        <span>
                          <span className="option-name">
                            Posicionamiento en México
                          </span>
                          <span className="option-meta">
                            {trip.mxPositioningLabel}
                          </span>
                        </span>
                      </span>
                      <span className="option-price tabular">
                        {formatMXN(trip.mxPositioningCost)}
                      </span>
                    </label>

                    <label
                      className={`option-row${toggles.includeVan ? ' option-row--active' : ''}`}
                    >
                      <span className="option-left">
                        <input
                          type="checkbox"
                          checked={toggles.includeVan}
                          onChange={(e) =>
                            onChangeToggles({
                              ...toggles,
                              includeVan: e.target.checked,
                            })
                          }
                        />
                        <span>
                          <span className="option-name">
                            Van privada local (aeropuertos y puerto)
                          </span>
                          <span className="option-meta">
                            Comodidad para 5 adultos y 5 maletas documentadas
                          </span>
                        </span>
                      </span>
                      <span className="option-price tabular">
                        {formatMXN(trip.vanCost)}
                      </span>
                    </label>

                    <label
                      className={`option-row${toggles.includeInsurance ? ' option-row--active' : ''}`}
                    >
                      <span className="option-left">
                        <input
                          type="checkbox"
                          checked={toggles.includeInsurance}
                          onChange={(e) =>
                            onChangeToggles({
                              ...toggles,
                              includeInsurance: e.target.checked,
                            })
                          }
                        />
                        <span>
                          <span className="option-name">
                            Seguro médico internacional (5 adultos)
                          </span>
                          <span className="option-meta">
                            MX$1,800 por persona aproximado
                          </span>
                        </span>
                      </span>
                      <span className="option-price tabular">
                        {formatMXN(data.meta.insuranceTotal5)}
                      </span>
                    </label>
                  </div>
                </section>

                <section className="detail-block">
                  <h2 className="detail-heading">
                    Renta de auto en Hertz por ciudad (opcional)
                  </h2>
                  <p className="detail-block-note">
                    {data.hertzRentals.fxNote}{' '}
                    {toggles.includeVan
                      ? 'Al activar una ciudad se descuenta automáticamente el traslado en van de su aeropuerto.'
                      : 'Activa las ciudades que quieras sumar a este presupuesto.'}
                  </p>
                  <div className="option-list">
                    {data.hertzRentals.destinations.map((dest) => {
                      const days =
                        dest.daysRule === 'byBaNights'
                          ? getTripCityNights(trip, 'ba')
                          : dest.defaultDays;
                      const calc = computeHertzDestinationCost(
                        dest,
                        days,
                        toggles.hertz.mzaTier,
                        data.meta.travelers,
                      );
                      const checked = toggles.hertz[dest.cityId];
                      const checkId = `${idPrefix}-dlg-hertz-${dest.cityId}`;

                      return (
                        <div
                          key={dest.cityId}
                          className={`hertz-dialog-card${checked ? ' hertz-dialog-card--active' : ''}`}
                        >
                          <label htmlFor={checkId} className="hertz-dialog-row">
                            <span className="option-left">
                              <input
                                id={checkId}
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  onChangeToggles({
                                    ...toggles,
                                    hertz: {
                                      ...toggles.hertz,
                                      [dest.cityId]: e.target.checked,
                                    },
                                  })
                                }
                              />
                              <span>
                                <span className="option-name">
                                  Hertz {dest.cityName} · {dest.airportCode} ({days} días)
                                </span>
                                <span className="option-meta">
                                  {calc.option.label} — USD {calc.option.usdPerDay}/día ({calc.option.usdRangeLabel}).{' '}
                                  {toggles.includeVan
                                    ? `Descuenta −${formatMXN(dest.vanDiscountMxn)} de van en ${dest.airportCode}.`
                                    : dest.practicalNote}
                                </span>
                              </span>
                            </span>
                            <span className="option-price tabular">
                              <span>{formatMXN(calc.total5)}</span>
                              <span className="breakdown-pp">
                                {formatMXN(calc.perPerson)} p/p
                              </span>
                            </span>
                          </label>

                          {dest.options.length > 1 && (
                            <fieldset className="hertz-dialog-tiers">
                              <legend className="sr-only">
                                Elegir vehículo en {dest.cityName}
                              </legend>
                              {dest.options.map((opt) => {
                                const optCalc = computeHertzDestinationCost(
                                  dest,
                                  days,
                                  opt.id as HertzMzaTier,
                                  data.meta.travelers,
                                );
                                const rId = `${idPrefix}-dlg-mza-${opt.id}`;
                                const isSel = toggles.hertz.mzaTier === opt.id;
                                return (
                                  <label
                                    key={opt.id}
                                    htmlFor={rId}
                                    className={`hertz-mini-radio${isSel ? ' hertz-mini-radio--active' : ''}`}
                                  >
                                    <input
                                      id={rId}
                                      type="radio"
                                      name={`${idPrefix}-dlg-mza-tier`}
                                      checked={isSel}
                                      onChange={() =>
                                        onChangeToggles({
                                          ...toggles,
                                          hertz: {
                                            ...toggles.hertz,
                                            mzaTier: opt.id as HertzMzaTier,
                                          },
                                        })
                                      }
                                    />
                                    <span className="tabular">
                                      {opt.shortLabel} ({formatMXN(optCalc.total5)} · {formatMXN(optCalc.perPerson)} p/p)
                                    </span>
                                  </label>
                                );
                              })}
                            </fieldset>
                          )}

                          <div className="hertz-dialog-foot">
                            <span className="hertz-dialog-tip">
                              {dest.practicalNote}
                            </span>
                            <a
                              href={dest.bookingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hertz-inline-link"
                            >
                              <span>
                                {dest.bookingDomain}
                                <span className="sr-only">
                                  {' '}
                                  (cotizar {dest.cityName})
                                </span>
                              </span>
                              <ExternalLink
                                size={13}
                                strokeWidth={1.9}
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="detail-block-note" style={{ marginTop: '10px', marginBottom: 0 }}>
                    <strong>Requisitos:</strong> licencia mexicana vigente, pasaporte y tarjeta de crédito física internacional del titular (no débito ni prepago).
                  </p>
                </section>

                <section className="detail-block">
                  <div className="notes-grid">
                    <div className="notes-panel">
                      <h4>A favor de esta opción</h4>
                      <ul>
                        {trip.pros.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="notes-panel">
                      <h4>Puntos a confirmar antes de reservar</h4>
                      <ul>
                        {trip.watchouts.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {tab === 'itinerario' && (
              <div>
                <section className="detail-block">
                  <h2 className="detail-heading">Vuelos internacionales</h2>
                  <div className="legs-grid">
                    <div className="leg-panel">
                      <p className="leg-label">{trip.outbound.direction}</p>
                      <p className="leg-route">{trip.outbound.route}</p>
                      <p className="leg-detail">
                        <strong>{trip.outbound.airline}</strong> ({trip.outbound.aircraft})
                      </p>
                      <p className="leg-detail tabular">
                        {trip.outbound.schedule} ({trip.outbound.duration})
                      </p>
                      <p className="leg-detail">{trip.outbound.stopsLabel}</p>
                      {trip.outbound.note && (
                        <p className="leg-detail">{trip.outbound.note}</p>
                      )}
                    </div>

                    <div className="leg-panel">
                      <p className="leg-label">{trip.inbound.direction}</p>
                      <p className="leg-route">{trip.inbound.route}</p>
                      <p className="leg-detail">
                        <strong>{trip.inbound.airline}</strong> ({trip.inbound.aircraft})
                      </p>
                      <p className="leg-detail tabular">
                        {trip.inbound.schedule} ({trip.inbound.duration})
                      </p>
                      <p className="leg-detail">{trip.inbound.stopsLabel}</p>
                      {trip.inbound.note && (
                        <p className="leg-detail">{trip.inbound.note}</p>
                      )}
                    </div>
                  </div>
                </section>

                <section className="detail-block">
                  <h2 className="detail-heading">Recorrido día por día</h2>
                  <ol className="timeline">
                    {trip.itinerary.map((step) => (
                      <li key={`${step.day}-${step.date}`} className="timeline-item">
                        <span className="timeline-dot" aria-hidden="true" />
                        <div className="timeline-date tabular">
                          {step.day} ({step.date}) — {step.city}
                        </div>
                        <div className="timeline-title">{step.title}</div>
                        <p className="timeline-desc">{step.detail}</p>
                      </li>
                    ))}
                  </ol>
                </section>

                {trip.otherViableDates && trip.otherViableDates.length > 0 && (
                  <section className="detail-block">
                    <h2 className="detail-heading">Otras fechas viables con esta misma ruta</h2>
                    <div className="card-meta-row">
                      {trip.otherViableDates.map((d) => (
                        <span key={d} className="pill pill--neutral tabular">
                          {d}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            )}

            {tab === 'alojamientos' && (
              <div>
                <div className="filter-group" style={{ marginBottom: '16px' }}>
                  <div className="segmented" role="group" aria-label="Elegir ciudad">
                    {trip.stops.map((stop) => (
                      <button
                        key={stop.cityId}
                        type="button"
                        aria-pressed={stayCity === stop.cityId}
                        onClick={() => setStayCity(stop.cityId)}
                      >
                        {stop.cityName} ({stop.nights}n)
                      </button>
                    ))}
                  </div>
                </div>

                {currentStopForCity && (
                  <p className="section-subtitle" style={{ marginBottom: '16px' }}>
                    Fechas en {currentStopForCity.cityName}:{' '}
                    <strong className="tabular">{currentStopForCity.dates}</strong>{' '}
                    ({currentStopForCity.nights} noches). Al cambiar un alojamiento, el total del viaje se actualiza al instante.
                  </p>
                )}

                <div className="stays-grid" style={{ marginTop: 0 }}>
                  {data.accommodations[stayCity].map((stay) => {
                    const nights = currentStopForCity?.nights ?? 4;
                    const price = getStayPrice(stay, trip.month, nights);
                    const isSelected =
                      cost.staysByCity[stayCity]?.stay.id === stay.id;

                    return (
                      <StayCard
                        key={stay.id}
                        stay={stay}
                        price={price}
                        nightsLabel={`${nights} noches`}
                        selected={isSelected}
                        onSelect={() => onUpdateStay(trip.id, stayCity, stay.id)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {tab === 'aviones' && (
              <div>
                <p className="section-subtitle" style={{ marginBottom: '16px' }}>
                  Comparativa de espacio en económica para tramos largos de 7 a 9 horas y media.
                </p>
                <div className="aircraft-grid" style={{ marginTop: 0 }}>
                  {data.aircraftComparison.map((plane) => (
                    <article key={plane.id} className="aircraft-card">
                      <div>
                        <span
                          className={`pill ${
                            plane.tier === 'top'
                              ? 'pill--ok'
                              : plane.tier === 'good'
                                ? 'pill--neutral'
                                : 'pill--warn'
                          }`}
                        >
                          {plane.airline}
                        </span>
                        <h3 className="aircraft-name" style={{ marginTop: '8px' }}>
                          {plane.aircraft}
                        </h3>
                        <p className="stay-zone">{plane.route}</p>
                      </div>

                      <dl className="aircraft-specs">
                        <dt>Filas</dt>
                        <dd>{plane.layout}</dd>
                        <dt>Piernas</dt>
                        <dd className="tabular">{plane.pitch}</dd>
                        <dt>Ancho</dt>
                        <dd className="tabular">{plane.width}</dd>
                        <dt>Pantallas</dt>
                        <dd>{plane.screens}</dd>
                        <dt>Extra</dt>
                        <dd>{plane.extraLegroom}</dd>
                      </dl>

                      <p className="aircraft-verdict">{plane.verdict}</p>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
