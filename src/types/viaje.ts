export type MonthFilter = 'all' | 'ene' | 'feb';
export type OriginFilter = 'all' | 'MEX' | 'CUN';
export type SortKey = 'vueltas' | 'costo' | 'comodidad';
export type CityId = 'mvd' | 'mza' | 'ba';
export type AccessibilityStatus = 'verified' | 'caution' | 'pending';
export type HertzMzaTier = 'spin7' | 'sw4';

export interface HertzSelection {
  mvd: boolean;
  mza: boolean;
  mzaTier: HertzMzaTier;
  ba: boolean;
}

export interface HertzVehicleOption {
  id: string;
  label: string;
  shortLabel: string;
  category: string;
  usdPerDay: number;
  usdRangeLabel: string;
  mxnPerDay: number;
  extrasLabel: string;
  extrasFlatMxn?: number;
  extrasPerDayMxn?: number;
  luggageNote: string;
}

export interface HertzDestination {
  cityId: CityId;
  cityName: string;
  branchName: string;
  airportCode: string;
  defaultDays: number;
  daysRule: 'fixed' | 'byBaNights';
  vanDiscountMxn: number;
  vanDiscountNote: string;
  practicalNote: string;
  recommendation: 'recommended' | 'optional' | 'caution';
  recommendationLabel: string;
  bookingUrl: string;
  bookingDomain: string;
  options: HertzVehicleOption[];
}

export interface HertzRentalsData {
  fxNote: string;
  transparencyNote: string;
  requirementsTitle: string;
  requirements: string[];
  destinations: HertzDestination[];
}

export interface RouteStop {
  cityId: CityId;
  cityName: string;
  nights: number;
  dates: string;
  checkIn: string;
  checkOut: string;
}

export interface FlightLeg {
  direction: string;
  route: string;
  airline: string;
  aircraft: string;
  duration: string;
  stopsLabel: string;
  schedule: string;
  note?: string;
}

export interface DayItem {
  day: string;
  date: string;
  city: string;
  title: string;
  detail: string;
}

export interface TripOption {
  id: string;
  title: string;
  routeDirection: string;
  routeClass: string;
  datesLabel: string;
  nights: number;
  month: 'ene' | 'feb';
  origin: 'MEX' | 'CUN';
  originLabel: string;
  vueltas: number;
  vueltasLabel: string;
  comfortScore: number;
  aircraftSummary: string;
  aircraftBadge: string;
  carnaval: boolean;
  carnavalNote: string;
  highlight?: string;
  otherViableDates?: string[];
  intlTotal: number;
  intlExtraOption?: {
    label: string;
    deltaTotal: number;
    note: string;
  };
  intlAltNote?: string;
  savingsNote?: string;
  mvdCrossingLegs: 1 | 2;
  defaultMdzTransport: string;
  defaultMvdTransport: string;
  defaultStays: Record<CityId, string>;
  vanCost: number;
  mxPositioningCost: number;
  mxPositioningLabel: string;
  stops: RouteStop[];
  outbound: FlightLeg;
  inbound: FlightLeg;
  itinerary: DayItem[];
  pros: string[];
  watchouts: string[];
}

export interface TransportOption {
  id: string;
  name: string;
  shortName: string;
  duration: string;
  detail: string;
  baggage: string;
  total5: number;
}

export interface AirbnbSubRatings {
  limpieza: number;
  veracidad: number;
  llegada: number;
  comunicacion: number;
  ubicacion: number;
  calidadPrecio: number;
}

export interface Accommodation {
  id: string;
  cityId: CityId;
  cityName: string;
  name: string;
  zone: string;
  photo: string;
  rating: string;
  subRatings?: AirbnbSubRatings;
  beds: string;
  bathrooms: string;
  accessibilityStatus: AccessibilityStatus;
  accessibilityLabel: string;
  accessibilityDetail: string;
  sandraApproved?: boolean;
  highlights: string[];
  priceByNights: {
    base8?: number;
    base9?: number;
    jan?: number;
    feb?: number;
    default: number;
  };
  availabilityNote?: string;
  airbnbUrl: string;
}

export interface AircraftComparison {
  id: string;
  airline: string;
  aircraft: string;
  route: string;
  layout: string;
  pitch: string;
  width: string;
  screens: string;
  extraLegroom: string;
  verdict: string;
  tier: 'top' | 'good' | 'tight';
}

export interface ViajeData {
  meta: {
    updatedAt: string;
    travelers: number;
    travelersSummary: string;
    accessibilityRule: string;
    baggageRule: string;
    windowLabel: string;
    carnavalDates: string;
    fxReference: string;
    insuranceTotal5: number;
  };
  internalTransport: {
    aepMdz: TransportOption[];
    mvdAep: TransportOption[];
  };
  accommodations: Record<CityId, Accommodation[]>;
  aircraftComparison: AircraftComparison[];
  hertzRentals: HertzRentalsData;
  trips: TripOption[];
}
