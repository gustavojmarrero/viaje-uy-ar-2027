import type {
  Accommodation,
  CityId,
  TripOption,
  ViajeData,
} from '../types/viaje';

export interface ExtraToggles {
  includeMxPositioning: boolean;
  includeVan: boolean;
  includeInsurance: boolean;
}

export interface TripOverrides {
  mdzTransportId?: string;
  mvdTransportId?: string;
  useIntlExtra?: boolean;
  stays?: Partial<Record<CityId, string>>;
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
  van: number;
  insurance: number;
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

  const mxPositioning = toggles.includeMxPositioning
    ? trip.mxPositioningCost
    : 0;
  const van = toggles.includeVan ? trip.vanCost : 0;
  const insurance = toggles.includeInsurance ? data.meta.insuranceTotal5 : 0;

  const total5 =
    intl + mdzInternal + mvdCrossing + staysTotal + mxPositioning + van + insurance;

  return {
    intl,
    intlExtra,
    mdzInternal,
    mvdCrossing,
    mvdCrossingLegs: trip.mvdCrossingLegs,
    staysByCity,
    staysTotal,
    mxPositioning,
    van,
    insurance,
    total5,
    perPerson: Math.round(total5 / data.meta.travelers),
    mdzOptionName: mdzOpt.shortName,
    mvdOptionName: mvdOpt.shortName,
  };
}
