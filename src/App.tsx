import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Car,
  MapPin,
  Plane,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import rawData from './data/viaje.json';
import {
  computeTripCost,
  DEFAULT_HERTZ_SELECTION,
  formatMXN,
  getActiveHertzSummary,
  getStayPrice,
  type ExtraToggles,
  type TripOverrides,
} from './lib/pricing';
import type {
  CityId,
  MonthFilter,
  OriginFilter,
  SortKey,
  ViajeData,
} from './types/viaje';
import { TripCard } from './components/TripCard';
import { StayCard } from './components/StayCard';
import { HertzRentalsSection } from './components/HertzRentalsSection';
import { TripDetailDialog } from './components/TripDetailDialog';
import { CompareDialog } from './components/CompareDialog';

const data = rawData as ViajeData;

const FAVORITES_KEY = 'viaje-uy-ar-2027-favorites';
const MAX_FAVORITES = 3;

export function App() {
  const [month, setMonth] = useState<MonthFilter>('all');
  const [origin, setOrigin] = useState<OriginFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('vueltas');
  const [toggles, setToggles] = useState<ExtraToggles>({
    includeMxPositioning: true,
    includeVan: true,
    includeInsurance: true,
    hertz: DEFAULT_HERTZ_SELECTION,
  });
  const [overridesMap, setOverridesMap] = useState<Record<string, TripOverrides>>({});
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((id): id is string => typeof id === 'string')
            .slice(0, MAX_FAVORITES);
        }
      }
    } catch {
      // Ignore storage errors in private browsing
    }
    return [];
  });
  const [activeTripId, setActiveTripId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [showcaseCity, setShowcaseCity] = useState<CityId>('mza');

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  const costMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeTripCost>>();
    for (const trip of data.trips) {
      map.set(
        trip.id,
        computeTripCost(trip, data, toggles, overridesMap[trip.id]),
      );
    }
    return map;
  }, [toggles, overridesMap]);

  const filteredTrips = useMemo(() => {
    const list = data.trips.filter((trip) => {
      if (month !== 'all' && trip.month !== month) return false;
      if (origin !== 'all' && trip.origin !== origin) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const costA = costMap.get(a.id)!.total5;
      const costB = costMap.get(b.id)!.total5;

      if (sortBy === 'vueltas') {
        return a.vueltas - b.vueltas || costA - costB;
      }
      if (sortBy === 'costo') {
        return costA - costB || a.vueltas - b.vueltas;
      }
      // comodidad
      return b.comfortScore - a.comfortScore || a.vueltas - b.vueltas || costA - costB;
    });
  }, [month, origin, sortBy, costMap]);

  const activeTrip = useMemo(
    () => data.trips.find((t) => t.id === activeTripId) ?? null,
    [activeTripId],
  );

  const favoriteTrips = useMemo(
    () =>
      favorites
        .map((id) => data.trips.find((t) => t.id === id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [favorites],
  );

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_FAVORITES) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleUpdateOverride = (
    tripId: string,
    patch: Partial<TripOverrides>,
  ) => {
    setOverridesMap((prev) => ({
      ...prev,
      [tripId]: {
        ...prev[tripId],
        ...patch,
      },
    }));
  };

  const handleUpdateStay = (tripId: string, cityId: CityId, stayId: string) => {
    setOverridesMap((prev) => ({
      ...prev,
      [tripId]: {
        ...prev[tripId],
        stays: {
          ...prev[tripId]?.stays,
          [cityId]: stayId,
        },
      },
    }));
  };

  const hertzSummary = useMemo(
    () => getActiveHertzSummary(toggles.hertz, data, 9),
    [toggles.hertz],
  );

  const resetFilters = () => {
    setMonth('all');
    setOrigin('all');
    setSortBy('vueltas');
  };

  return (
    <>
      <a href="#opciones" className="skip-link">
        Saltar a las opciones de viaje
      </a>

      <header className="site-header">
        <div className="container">
          <div className="header-grid">
            <div>
              <h1 className="site-title">Uruguay y Argentina 2027</h1>
              <p className="site-lead">
                Opciones verificadas para cinco adultos en enero y febrero de 2027, ordenadas de menos a más vueltas.
              </p>
            </div>
            <div className="header-updated">
              Actualizado: {data.meta.updatedAt}
            </div>
          </div>

          <ul className="trip-facts" aria-label="Reglas del viaje">
            <li>
              <Calendar size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Ventana: 11 ene al 28 feb (15–17 noches)</span>
            </li>
            <li>
              <ShieldCheck size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Nubia sin elevador (1 planta o 1er–3er piso)</span>
            </li>
            <li>
              <Briefcase size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>1 maleta 23 kg + equipaje de mano incluidos</span>
            </li>
            <li>
              <Plane size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Internos solo Aeroparque (AEP)</span>
            </li>
            <li>
              <MapPin size={16} strokeWidth={1.85} aria-hidden="true" />
              <span>Mendoza en Centro / 5ta Sección</span>
            </li>
          </ul>
        </div>
      </header>

      <section className="filter-bar" aria-label="Filtros y orden">
        <div className="container">
          <div className="filter-row">
            <div className="filter-groups">
              <div className="filter-group">
                <span className="filter-label" id="label-mes">
                  Mes
                </span>
                <div
                  className="segmented"
                  role="group"
                  aria-labelledby="label-mes"
                >
                  {(
                    [
                      ['all', 'Todos'],
                      ['ene', 'Enero'],
                      ['feb', 'Febrero'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={month === val}
                      onClick={() => setMonth(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <span className="filter-label" id="label-salida">
                  Salida
                </span>
                <div
                  className="segmented"
                  role="group"
                  aria-labelledby="label-salida"
                >
                  {(
                    [
                      ['all', 'Todas'],
                      ['MEX', 'CDMX'],
                      ['CUN', 'Cancún'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={origin === val}
                      onClick={() => setOrigin(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-group">
                <label className="filter-label" htmlFor="sort-select">
                  Ordenar
                </label>
                <select
                  id="sort-select"
                  className="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                >
                  <option value="vueltas">Menos vueltas primero</option>
                  <option value="costo">Menor costo total</option>
                  <option value="comodidad">Más cómodo en vuelo</option>
                </select>
              </div>
            </div>

            <div className="filter-actions">
              <button
                type="button"
                className="btn-compare"
                disabled={favorites.length < 2}
                onClick={() => setCompareOpen(true)}
              >
                <Scale size={16} strokeWidth={2} aria-hidden="true" />
                <span className="tabular">
                  {favorites.length < 2
                    ? `Comparar favoritos (${favorites.length}/3)`
                    : `Comparar ${favorites.length} favoritos`}
                </span>
              </button>
            </div>
          </div>

          <div className="extras-strip">
            <div
              className="extras-toggles"
              role="group"
              aria-label="Incluir gastos adicionales en los totales"
            >
              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={toggles.includeMxPositioning}
                  onChange={(e) =>
                    setToggles((prev) => ({
                      ...prev,
                      includeMxPositioning: e.target.checked,
                    }))
                  }
                />
                <span>Traslados en México (MID y Orizaba)</span>
              </label>

              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={toggles.includeVan}
                  onChange={(e) =>
                    setToggles((prev) => ({
                      ...prev,
                      includeVan: e.target.checked,
                    }))
                  }
                />
                <span>Van privada local</span>
              </label>

              <label className="toggle-chip">
                <input
                  type="checkbox"
                  checked={toggles.includeInsurance}
                  onChange={(e) =>
                    setToggles((prev) => ({
                      ...prev,
                      includeInsurance: e.target.checked,
                    }))
                  }
                />
                <span>Seguro médico (5)</span>
              </label>

              <a
                href="#renta-hertz"
                className={`hertz-jump-chip tabular${hertzSummary.count > 0 ? ' hertz-jump-chip--active' : ''}`}
              >
                <Car size={15} strokeWidth={1.85} aria-hidden="true" />
                <span>
                  {hertzSummary.count === 0
                    ? 'Renta Hertz (ver costos)'
                    : `Hertz: ${hertzSummary.shortLabels.join(' + ')} (+${formatMXN(hertzSummary.total5)})`}
                </span>
              </a>
            </div>

            <div className="results-count tabular" aria-live="polite">
              {filteredTrips.length}{' '}
              {filteredTrips.length === 1 ? 'opción viable' : 'opciones viables'}
              {favorites.length === 1
                ? ' — elige 1 favorito más para comparar'
                : ''}
            </div>
          </div>
        </div>
      </section>

      <main id="opciones" className="main-content">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Opciones de viaje</h2>
            <p className="section-subtitle">
              Toca una tarjeta para ver el itinerario día por día, cambiar alojamientos o ajustar los vuelos internos.
            </p>
          </div>

          {filteredTrips.length === 0 ? (
            <div className="empty-state">
              <h3>No hay combinaciones con esos filtros</h3>
              <p>
                Prueba volver a mostrar todos los meses o las dos ciudades de salida.
              </p>
              <button
                type="button"
                className="btn-secondary"
                onClick={resetFilters}
              >
                Mostrar todas las opciones
              </button>
            </div>
          ) : (
            <div className="trips-grid">
              {filteredTrips.map((trip) => (
                <TripCard
                  key={trip.id}
                  trip={trip}
                  cost={costMap.get(trip.id)!}
                  isFavorite={favorites.includes(trip.id)}
                  canAddFavorite={favorites.length < MAX_FAVORITES}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenDetail={setActiveTripId}
                />
              ))}
            </div>
          )}

          <HertzRentalsSection
            data={data}
            hertz={toggles.hertz}
            includeVan={toggles.includeVan}
            onChangeHertz={(nextHertz) =>
              setToggles((prev) => ({
                ...prev,
                hertz: nextHertz,
              }))
            }
          />

          <section
            className="showcase-section"
            aria-labelledby="alojamientos-titulo"
          >
            <div className="section-header">
              <div>
                <h2 id="alojamientos-titulo" className="section-title">
                  Alojamientos preseleccionados por ciudad
                </h2>
                <p className="section-subtitle">
                  Solo propiedades con 3 camas dobles/queen/king, 2 o más baños y revisión de accesibilidad para Nubia.
                </p>
              </div>

              <div className="segmented" role="group" aria-label="Ciudad de alojamiento">
                {(
                  [
                    ['mza', 'Mendoza (Centro y 5ta)'],
                    ['ba', 'Buenos Aires'],
                    ['mvd', 'Montevideo'],
                  ] as const
                ).map(([cityKey, label]) => (
                  <button
                    key={cityKey}
                    type="button"
                    aria-pressed={showcaseCity === cityKey}
                    onClick={() => setShowcaseCity(cityKey)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="stays-grid">
              {data.accommodations[showcaseCity].map((stay, idx) => {
                const refNights =
                  showcaseCity === 'ba' ? 9 : showcaseCity === 'mza' ? 4 : 3;
                const refPrice = getStayPrice(stay, 'feb', refNights);
                return (
                  <StayCard
                    key={stay.id}
                    stay={stay}
                    price={refPrice}
                    nightsLabel={`${refNights} noches ref.`}
                    prioritizeImage={idx === 0}
                  />
                );
              })}
            </div>
          </section>

          <section
            className="showcase-section"
            aria-labelledby="aviones-titulo"
          >
            <div className="section-header">
              <div>
                <h2 id="aviones-titulo" className="section-title">
                  Comodidad de aviones en tramo largo
                </h2>
                <p className="section-subtitle">
                  Referencia rápida de cabina, filas y espacio para piernas antes de decidir la aerolínea.
                </p>
              </div>
            </div>

            <div className="aircraft-grid">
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
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            Página privada del viaje familiar Uruguay–Argentina 2027 (no indexada). Nada está reservado ni pagado.
          </span>
          <span>
            {data.meta.fxReference} — Carnaval AR/UY: {data.meta.carnavalDates}
          </span>
        </div>
      </footer>

      <TripDetailDialog
        trip={activeTrip}
        data={data}
        toggles={toggles}
        overrides={activeTrip ? overridesMap[activeTrip.id] : undefined}
        isFavorite={activeTrip ? favorites.includes(activeTrip.id) : false}
        canAddFavorite={favorites.length < MAX_FAVORITES}
        onClose={() => setActiveTripId(null)}
        onToggleFavorite={handleToggleFavorite}
        onChangeToggles={setToggles}
        onUpdateOverride={handleUpdateOverride}
        onUpdateStay={handleUpdateStay}
      />

      <CompareDialog
        open={compareOpen}
        trips={favoriteTrips}
        data={data}
        toggles={toggles}
        overridesMap={overridesMap}
        onClose={() => setCompareOpen(false)}
        onRemoveFavorite={handleToggleFavorite}
        onOpenDetail={(id) => setActiveTripId(id)}
      />
    </>
  );
}
