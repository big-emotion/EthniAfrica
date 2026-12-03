/**
 * Compare Types
 *
 * Type-safe contract shared by the comparisonDataTransformer and every
 * downstream comparator surface (page, API, OG card). Sections mirror the
 * strict-model content keys for each entity type (public/modele-*.json) —
 * no derived/computed fields belong in this shape.
 */

import type {
  CountryId,
  LanguageFamilyId,
  LanguageFamilyContent,
  PeopleContent,
  PeopleId,
  HistoricalNamesSection,
  Kingdom,
  MajorPeopleEntry,
  CultureSection,
  HistoricalFactsSection,
  DemographicsSection,
} from "./afrik";

// ==========================================
// ENTITY PAYLOADS
// ==========================================

export interface ComparePeopleEntity extends Pick<
  PeopleContent,
  | "appellations"
  | "origins"
  | "organization"
  | "languages"
  | "culture"
  | "historicalRole"
  | "demography"
> {
  type: "peuple";
  id: PeopleId;
  label: string;
}

export interface CompareCountryEntity {
  type: "pays";
  id: CountryId;
  label: string;
  historicalNames?: HistoricalNamesSection;
  kingdoms?: Kingdom[];
  majorPeoples?: MajorPeopleEntry[];
  culture?: CultureSection;
  historicalFacts?: HistoricalFactsSection;
  demographics?: DemographicsSection;
}

export interface CompareFamilyEntity extends Pick<
  LanguageFamilyContent,
  | "decolonialHeader"
  | "generalInfo"
  | "associatedPeoples"
  | "linguisticCharacteristics"
  | "historyAndOrigins"
  | "distribution"
> {
  type: "famille";
  id: LanguageFamilyId;
  label: string;
}

export type CompareEntityPayload =
  ComparePeopleEntity | CompareCountryEntity | CompareFamilyEntity;

export type CompareEntityType = CompareEntityPayload["type"];

// ==========================================
// COMPARABLE ROWS REGISTRY
// ==========================================

/**
 * Per-entity-type registry of comparable field keys, derived from the
 * strict-model `content` keys (minus `sources`, which is a citation list,
 * not a comparable value).
 */
// @req REQ-097
export const COMPARABLE_ROWS: Record<CompareEntityType, readonly string[]> = {
  peuple: [
    "appellations",
    "origins",
    "organization",
    "languages",
    "culture",
    "historicalRole",
    "demography",
  ],
  pays: [
    "historicalNames",
    "kingdoms",
    "majorPeoples",
    "culture",
    "historicalFacts",
    "demographics",
  ],
  famille: [
    "decolonialHeader",
    "generalInfo",
    "associatedPeoples",
    "linguisticCharacteristics",
    "historyAndOrigins",
    "distribution",
  ],
} as const;
