import type {
  Accommodation,
  CityId,
  HertzDestination,
  HertzMzaTier,
  HertzSelection,
  HertzVehicleOption,
  TripOption,
  ViajeData,
} from '../types/viaje';

export const DEFAULT_HERTZ_SELECTION: HertzSelection = {
  mvd: false,
  mza: false,
  mzaTier: 'spin7',
  ba: false,
};

export interface ExtraToggles {
  includeMxPositioning: boolean;
  includeVan: boolean;
  includeInsurance: boolean;
  hertz: HertzSelection;
}

export interface TripOverrides {
  mdzTransportId?: string;
  mvdTransportId?: string;
  useIntlExtra?: boolean;
  stays?: Partial<Record<CityId, string>>;
}

export interface HertzBreakdownItem {
  cityId: CityId;
  cityName: string;
  airportCode: string;
  days: number;
  optionLabel: string;
  shortLabel: string;
  rentalMxn: number;
  extrasMxn: number;
  total5: number;
  perPerson: number;
  vanDiscountMxn: number;
}

export interface CostBreakdown {
  intl: number;
  intlExtra: number;
  mdzInternal: number;
  mvdCrossing: number;
  mvdCrossingLegs: 1 | 2;
  staysByCity: Record<CityId, { stay: Accommodation; price: number; nights: number }>;
  staysTotal: number;
  mxPositioning: number;
  vanBase: number;
  vanDiscount: number;
  van: number;
  insurance: number;
  hertzItems: HertzBreakdownItem[];
  hertzTotal: number;
  total5: number;
  perPerson: number;
  mdzOptionName: string;
  mvdOptionName: string;
}

const mxnFormatter = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 0,
});

export function formatMXN(amount: number): string {
  return `MX$${mxnFormatter.format(Math.round(amount))}`;
}

export function getHertzOption(
  dest: HertzDestination,
  mzaTier: HertzMzaTier,
): HertzVehicleOption {
  if (dest.cityId === 'mza') {
    return (
      dest.options.find((opt) => opt.id === mzaTier) ?? dest.options[0]
    );
  }
  return dest.options[0];
}

export function computeHertzDestinationCost(
  dest: HertzDestination,
  days: number,
  mzaTier: HertzMzaTier,
  travelers = 5,
): {
  option: HertzVehicleOption;
  days: number;
  rentalMxn: number;
  extrasMxn: number;
  total5: number;
  perPerson: number;
} {
  const option = getHertzOption(dest, mzaTier);
  const rentalMxn = option.mxnPerDay * days;
  const extrasMxn =
    option.extrasFlatMxn ?? (option.extrasPerDayMxn ?? 0) * days;
  const total5 = rentalMxn + extrasMxn;

  return {
    option,
    days,
    rentalMxn,
    extrasMxn,
    total5,
    perPerson: Math.round(total5 / travelers),
  };
}

export function getTripCityNights(trip: TripOption, cityId: CityId): number {
  const found = trip.stops.find((stop) => stop.cityId === cityId);
  if (found) return found.nights;
  if (cityId === 'ba') return 9;
  if (cityId === 'mza') return 4;
  return 3;
}

export function getActiveHertzSummary(
  hertz: HertzSelection,
  data: ViajeData,
  baDays = 9,
): {
  count: number;
  shortLabels: string[];
  total5: number;
  perPerson: number;
  vanDiscount: number;
} {
  const shortLabels: string[] = [];
  let total5 = 0;
  let vanDiscount = 0;

  for (const dest of data.hertzRentals.destinations) {
    const enabled = hertz[dest.cityId];
    if (!enabled) continue;
    const days = dest.daysRule === 'byBaNights' ? baDays : dest.defaultDays;
    const calc = computeHertzDestinationCost(
      dest,
      days,
      hertz.mzaTier,
      data.meta.travelers,
    );
    total5 += calc.total5;
    vanDiscount += dest.vanDiscountMxn;
    const tag =
      dest.cityId === 'mza'
        ? `MZA ${hertz.mzaTier === 'sw4' ? 'SW4' : '7p'}`
        : dest.cityId.toUpperCase();
    shortLabels.push(tag);
  }

  return {
    count: shortLabels.length,
    shortLabels,
    total5,
    perPerson: Math.round(total5 / data.meta.travelers),
    vanDiscount,
  };
}

export function getStayPrice(
  stay: Accommodation,
  month: 'ene' | 'feb',
  nights: number,
): number {
  if (stay.cityId === 'ba') {
    if (nights <= 8 && stay.priceByNights.base8) return stay.priceByNights.base8;
    if (nights >= 9 && stay.priceByNights.base9) return stay.priceByNights.base9;
    return stay.priceByNights.default;
  }
  if (month === 'ene' && stay.priceByNights.jan) return stay.priceByNights.jan;
  if (month === 'feb' && stay.priceByNights.feb) return stay.priceByNights.feb;
  return stay.priceByNights.default;
}

export function computeTripCost(
  trip: TripOption,
  data: ViajeData,
  toggles: ExtraToggles,
  overrides?: TripOverrides,
): CostBreakdown {
  const mdzId = overrides?.mdzTransportId ?? trip.defaultMdzTransport;
  const mvdId = overrides?.mvdTransportId ?? trip.defaultMvdTransport;

  const mdzOpt =
    data.internalTransport.aepMdz.find((o) => o.id === mdzId) ??
    data.internalTransport.aepMdz[0];
  const mvdOpt =
    data.internalTransport.mvdAep.find((o) => o.id === mvdId) ??
    data.internalTransport.mvdAep[0];

  const intlExtra =
    overrides?.useIntlExtra && trip.intlExtraOption
      ? trip.intlExtraOption.deltaTotal
      : 0;
  const intl = trip.intlTotal + intlExtra;
  const mdzInternal = mdzOpt.total5;
  const mvdCrossing = mvdOpt.total5 * trip.mvdCrossingLegs;

  const staysByCity = {} as Record<
    CityId,
    { stay: Accommodation; price: number; nights: number }
  >;

  let staysTotal = 0;
  for (const stop of trip.stops) {
    const cityStays = data.accommodations[stop.cityId];
    const chosenId =
      overrides?.stays?.[stop.cityId] ?? trip.defaultStays[stop.cityId];
    const stay =
      cityStays.find((s) => s.id === chosenId) ?? cityStays[0];
    const price = getStayPrice(stay, trip.month, stop.nights);
    staysByCity[stop.cityId] = {
      stay,
      price,
      nights: stop.nights,
    };
    staysTotal += price;
  }

  const hertzItems: HertzBreakdownItem[] = [];
  let hertzTotal = 0;
  let rawVanDiscount = 0;

  for (const dest of data.hertzRentals.destinations) {
    if (!toggles.hertz[dest.cityId]) continue;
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
    hertzItems.push({
      cityId: dest.cityId,
      cityName: dest.cityName,
      airportCode: dest.airportCode,
      days: calc.days,
      optionLabel: calc.option.label,
      shortLabel: calc.option.shortLabel,
      rentalMxn: calc.rentalMxn,
      extrasMxn: calc.extrasMxn,
      total5: calc.total5,
      perPerson: calc.perPerson,
      vanDiscountMxn: dest.vanDiscountMxn,
    });
    hertzTotal += calc.total5;
    rawVanDiscount += dest.vanDiscountMxn;
  }

  const mxPositioning = toggles.includeMxPositioning
    ? trip.mxPositioningCost
    : 0;
  const vanBase = toggles.includeVan ? trip.vanCost : 0;
  const vanDiscount = toggles.includeVan
    ? Math.min(vanBase, rawVanDiscount)
    : 0;
  const van = Math.max(0, vanBase - vanDiscount);
  const insurance = toggles.includeInsurance ? data.meta.insuranceTotal5 : 0;

  const total5 =
    intl +
    mdzInternal +
    mvdCrossing +
    staysTotal +
    mxPositioning +
    van +
    insurance +
    hertzTotal;

  return {
    intl,
    intlExtra,
    mdzInternal,
    mvdCrossing,
    mvdCrossingLegs: trip.mvdCrossingLegs,
    staysByCity,
    staysTotal,
    mxPositioning,
    vanBase,
    vanDiscount,
    van,
    insurance,
    hertzItems,
    hertzTotal,
    total5,
    perPerson: Math.round(total5 / data.meta.travelers),
    mdzOptionName: mdzOpt.shortName,
    mvdOptionName: mvdOpt.shortName,
  };
}
