import { useId } from 'react';
import { Car, CreditCard, ExternalLink, Info } from 'lucide-react';
import {
  computeHertzDestinationCost,
  formatMXN,
  getActiveHertzSummary,
} from '../lib/pricing';
import type {
  CityId,
  HertzMzaTier,
  HertzSelection,
  ViajeData,
} from '../types/viaje';

interface HertzRentalsSectionProps {
  data: ViajeData;
  hertz: HertzSelection;
  includeVan: boolean;
  onChangeHertz: (next: HertzSelection) => void;
}

export function HertzRentalsSection({
  data,
  hertz,
  includeVan,
  onChangeHertz,
}: HertzRentalsSectionProps) {
  const idPrefix = useId();
  const { hertzRentals } = data;
  const summary = getActiveHertzSummary(hertz, data, 9);

  const toggleCity = (cityId: CityId, checked: boolean) => {
    onChangeHertz({
      ...hertz,
      [cityId]: checked,
    });
  };

  const setMzaTier = (tier: HertzMzaTier) => {
    onChangeHertz({
      ...hertz,
      mzaTier: tier,
    });
  };

  return (
    <section
      id="renta-hertz"
      className="showcase-section"
      aria-labelledby="renta-hertz-titulo"
    >
      <div className="section-header">
        <div>
          <h2 id="renta-hertz-titulo" className="section-title">
            Renta de auto en Hertz por destino
          </h2>
          <p className="section-subtitle">
            Estimados de verano 2027 para 5 adultos con 5 maletas de 20 kg y 5 equipajes de mano. Activa las ciudades que quieras sumar a todas las opciones de viaje.
          </p>
        </div>

        <div className="hertz-summary-badge tabular" aria-live="polite">
          <Car size={16} strokeWidth={1.85} aria-hidden="true" />
          {summary.count === 0 ? (
            <span>Sin auto Hertz sumado al total</span>
          ) : (
            <span>
              Sumado ({summary.shortLabels.join(' + ')}):{' '}
              <strong>{formatMXN(summary.total5)}</strong> (
              {formatMXN(summary.perPerson)} p/p
              {hertz.ba ? ', ref. 9d BA' : ''})
            </span>
          )}
        </div>
      </div>

      <div className="hertz-grid">
        {hertzRentals.destinations.map((dest) => {
          const isChecked = hertz[dest.cityId];
          const checkboxId = `${idPrefix}-hertz-${dest.cityId}`;
          const isBa = dest.daysRule === 'byBaNights';

          const calc8 = isBa
            ? computeHertzDestinationCost(
                dest,
                8,
                hertz.mzaTier,
                data.meta.travelers,
              )
            : null;
          const calcMain = computeHertzDestinationCost(
            dest,
            dest.defaultDays,
            hertz.mzaTier,
            data.meta.travelers,
          );

          const recPillClass =
            dest.recommendation === 'recommended'
              ? 'pill--ok'
              : dest.recommendation === 'optional'
                ? 'pill--neutral'
                : 'pill--warn';

          return (
            <article
              key={dest.cityId}
              className={`hertz-card${isChecked ? ' hertz-card--active' : ''}`}
            >
              <header className="hertz-card-head">
                <div className="hertz-card-title-row">
                  <h3 className="hertz-city-name">{dest.cityName}</h3>
                  <span className="pill pill--neutral tabular">
                    {isBa ? '8 o 9 días' : `${dest.defaultDays} días`}
                  </span>
                </div>
                <p className="hertz-branch">
                  {dest.branchName} ({dest.airportCode})
                </p>
                <div className="card-meta-row">
                  <span className={`pill ${recPillClass}`}>
                    {dest.recommendationLabel}
                  </span>
                </div>
              </header>

              <label htmlFor={checkboxId} className="hertz-toggle-bar">
                <input
                  id={checkboxId}
                  type="checkbox"
                  checked={isChecked}
                  onChange={(e) => toggleCity(dest.cityId, e.target.checked)}
                />
                <span>
                  {isChecked
                    ? `Incluido en el presupuesto (${dest.cityName})`
                    : `Sumar Hertz ${dest.cityName} al presupuesto`}
                </span>
              </label>

              {dest.options.length > 1 && (
                <fieldset className="hertz-tier-fieldset">
                  <legend className="hertz-tier-legend">
                    Categoría en {dest.cityName}
                  </legend>
                  <div className="hertz-tier-list">
                    {dest.options.map((opt) => {
                      const optCalc = computeHertzDestinationCost(
                        dest,
                        dest.defaultDays,
                        opt.id as HertzMzaTier,
                        data.meta.travelers,
                      );
                      const radioId = `${idPrefix}-mza-tier-${opt.id}`;
                      const selected = hertz.mzaTier === opt.id;
                      return (
                        <label
                          key={opt.id}
                          htmlFor={radioId}
                          className={`hertz-tier-option${selected ? ' hertz-tier-option--active' : ''}`}
                        >
                          <span className="hertz-tier-left">
                            <input
                              id={radioId}
                              type="radio"
                              name={`${idPrefix}-mza-tier`}
                              checked={selected}
                              onChange={() =>
                                setMzaTier(opt.id as HertzMzaTier)
                              }
                            />
                            <span>
                              <span className="hertz-tier-name">
                                {opt.shortLabel}
                              </span>
                              <span className="hertz-tier-usd tabular">
                                USD {opt.usdPerDay}/día
                              </span>
                            </span>
                          </span>
                          <span className="hertz-tier-price tabular">
                            <span>{formatMXN(optCalc.total5)}</span>
                            <span className="breakdown-pp">
                              {formatMXN(optCalc.perPerson)} p/p
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div
                className={`hertz-price-block tabular${isBa ? ' hertz-price-block--stacked' : ''}`}
              >
                {isBa && calc8 ? (
                  <>
                    <div>
                      <span className="price-pp-label">Total 5 adultos</span>
                      <span className="hertz-price-range">
                        {formatMXN(calc8.total5)} <small>(8d)</small> ·{' '}
                        {formatMXN(calcMain.total5)} <small>(9d)</small>
                      </span>
                    </div>
                    <div className="price-total-block">
                      <span className="price-total-label">Por persona</span>
                      <span className="price-total-value">
                        {formatMXN(calc8.perPerson)}–{formatMXN(calcMain.perPerson)} p/p
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="price-pp-label">Total 5 adultos</span>
                      <span className="hertz-price-main">
                        {formatMXN(calcMain.total5)}
                      </span>
                    </div>
                    <div className="price-total-block">
                      <span className="price-total-label">Por persona</span>
                      <span className="price-total-value">
                        {formatMXN(calcMain.perPerson)} p/p
                      </span>
                    </div>
                  </>
                )}
              </div>

              <dl className="aircraft-specs hertz-specs">
                <dt>Vehículo</dt>
                <dd>{calcMain.option.label}</dd>
                <dt>Tarifa ref.</dt>
                <dd className="tabular">
                  USD {calcMain.option.usdPerDay}/día ({calcMain.option.usdRangeLabel})
                </dd>
                <dt>Desglose</dt>
                <dd className="tabular">
                  {isBa
                    ? `${formatMXN(calcMain.option.mxnPerDay)}/día + ${calcMain.option.extrasLabel}`
                    : `${calcMain.days} días ${formatMXN(calcMain.rentalMxn)} + ${calcMain.option.extrasLabel.toLowerCase()} ${formatMXN(calcMain.extrasMxn)}`}
                </dd>
                <dt>Equipaje</dt>
                <dd>{calcMain.option.luggageNote}</dd>
                <dt>Van local</dt>
                <dd className="tabular">
                  {includeVan
                    ? `Descuenta −${formatMXN(dest.vanDiscountMxn)} de traslados en ${dest.airportCode} al activarla`
                    : `Van privada desactivada (sin descuento adicional)`}
                </dd>
              </dl>

              <p className="hertz-note">{dest.practicalNote}</p>

              <footer className="hertz-card-footer">
                <a
                  href={dest.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="stay-link"
                >
                  <span>
                    Cotizar en {dest.bookingDomain}
                    <span className="sr-only"> para {dest.cityName}</span>
                  </span>
                  <ExternalLink size={14} strokeWidth={1.9} aria-hidden="true" />
                </a>
              </footer>
            </article>
          );
        })}
      </div>

      <div className="hertz-footnotes">
        <div className="hertz-footnote-col">
          <h3 className="hertz-footnote-title">
            <CreditCard size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>{hertzRentals.requirementsTitle}</span>
          </h3>
          <ul className="hertz-req-list">
            {hertzRentals.requirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </div>

        <div className="hertz-footnote-col">
          <h3 className="hertz-footnote-title">
            <Info size={16} strokeWidth={1.85} aria-hidden="true" />
            <span>Tarifas estimadas de temporada alta</span>
          </h3>
          <p className="hertz-footnote-text">{hertzRentals.transparencyNote}</p>
          <p className="hertz-footnote-text">{hertzRentals.fxNote}</p>
        </div>
      </div>
    </section>
  );
}
