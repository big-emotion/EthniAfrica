#!/usr/bin/env tsx
/**
 * Script de validation des données AFRIK - Étape 6
 *
 * Vérifie :
 * 1. IDs cohérents (FLG_, PPL_, codes ISO)
 * 2. Langue → famille linguistique OK
 * 3. Peuple → pays OK
 * 4. Termes coloniaux contextualisés
 * 5. Sections TXT complètes
 * 6. Origines et appellations (exonymes/endonymes) enrichies
 */

import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";
import { parse } from "csv-parse/sync";
import { evaluateSourceUrl } from "@/lib/sources/authorized-source-catalog";
import { parseKingdomPeriod } from "./afrik/parseKingdomPeriod";
import { parseRelationFile } from "../src/lib/afrik/parsers/relationParser";
import { parseDossierFile } from "../src/lib/afrik/parsers/dossierParser";
import { parsePlaceFile } from "../src/lib/afrik/parsers/placeParser";
import { parseNameHistory } from "../src/lib/afrik/parsers/nameHistoryParser";
import { isSingleNameAppellation } from "../src/lib/afrik/parsers/appellationGrammar";
import { parsePatronymeFile } from "../src/lib/afrik/parsers/patronymeParser";
import { SOURCE_KINDS, type SourceTier } from "../src/types/sources";
// The same resolver the globe uses, so this gate and the rendering can never
// disagree about which countries are drawable.
import { getAdmin0Rings } from "../src/lib/atlas/overlays";
import {
  SEARCH_ANSWER_FOLLOW_UP_MAX_LENGTH,
  SEARCH_ANSWER_LEAD_MAX_LENGTH,
  searchAnswerSentenceProblems,
  type SearchAnswerSentenceProblem,
} from "../src/lib/search/answer";
import { violatesReaderRegister } from "../src/lib/editorial/readerRegister";

// ─── Exported ValidationResult (FR26-FR31) ───────────────────────────────────

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
}

// Legacy internal result shape (used by existing validation functions only)
export interface LegacyValidationResult {
  category: string;
  status: "success" | "warning" | "error";
  message: string;
  details?: string[];
}

interface CSVRow {
  [key: string]: string;
}

interface LanguageCsvRow {
  id_langue?: string;
  code_iso_639_3?: string;
  id_famille?: string;
}

const AFRIK_ROOT = path.join(__dirname, "../dataset/source/afrik");
const PUBLIC_ROOT = path.join(__dirname, "../public");
const ISO_639_3_PATTERN = /^[a-z]{3}$/;

// Charger les CSV
function loadCSV(filePath: string): CSVRow[] {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    return parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: true, // Permet des colonnes incohérentes
      relax_quotes: true,
    });
  } catch (error) {
    console.error(`Erreur lors du chargement de ${filePath}:`, error);
    return [];
  }
}

// Extraire les IDs d'un fichier TXT
function extractIDs(content: string): {
  flg?: string;
  ppl?: string;
  pays?: string;
  iso?: string;
} {
  const ids: { flg?: string; ppl?: string; pays?: string; iso?: string } = {};

  // FLG_
  const flgMatch = content.match(/FLG_[A-Z_]+/);
  if (flgMatch) ids.flg = flgMatch[0];

  // PPL_ - chercher d'abord l'ID complet dans la ligne "Identifiant peuple"
  const pplIdMatch = content.match(
    /Identifiant.*?peuple.*?:\s*(PPL_[A-Z_0-9,\s]+(?:,\s*PPL_[A-Z_0-9]+)*)/i
  );
  if (pplIdMatch) {
    ids.ppl = pplIdMatch[1].trim();
  } else {
    // Fallback : chercher dans "Identifiant :" ou "Identifiant peuple (ID) :"
    const pplIdMatch2 = content.match(
      /Identifiant.*?:\s*(PPL_[A-Z_0-9,\s]+(?:,\s*PPL_[A-Z_0-9]+)*)/i
    );
    if (pplIdMatch2) {
      ids.ppl = pplIdMatch2[1].trim();
    } else {
      // Fallback : chercher le premier PPL_ trouvé
      const pplMatch = content.match(/PPL_[A-Z_0-9]+/);
      if (pplMatch) ids.ppl = pplMatch[0];
    }
  }

  // Code pays ISO (3 lettres majuscules) - chercher spécifiquement dans la ligne "Identifiant pays"
  const paysIdMatch = content.match(/Identifiant pays.*?:\s*([A-Z]{3})/i);
  if (paysIdMatch) {
    ids.pays = paysIdMatch[1];
  } else {
    // Fallback : chercher un code pays ISO (3 lettres majuscules) mais exclure "ISO" lui-même
    const paysMatch = content.match(/\b([A-Z]{3})\b/);
    if (paysMatch && paysMatch[1].length === 3 && paysMatch[1] !== "ISO") {
      ids.pays = paysMatch[1];
    }
  }

  // Code ISO 639-3 (3 lettres minuscules)
  const isoMatch = content.match(/ISO 639-3[:\s]+([a-z]{3})/i);
  if (isoMatch) {
    ids.iso = isoMatch[1].toLowerCase();
  }

  return ids;
}

// Vérifier si une section est complète (non vide et pas juste "N/A")
function isSectionComplete(content: string, sectionTitle: string): boolean {
  const regex = new RegExp(
    `#+\\s*${sectionTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[^#]*`,
    "i"
  );
  const match = content.match(regex);
  if (!match) return false;

  const sectionContent = match[0];
  // Vérifier qu'il y a du contenu significatif (pas juste "N/A", "-", ou vide)
  const meaningfulContent = sectionContent.split("\n").filter((line) => {
    const trimmed = line.trim();
    return (
      trimmed &&
      !trimmed.match(
        /^[-:]?\s*(N\/A|Non applicable|N\/A|A compléter|\.\.\.)$/i
      ) &&
      trimmed.length > 3
    );
  });

  return meaningfulContent.length > 0;
}

// Vérifier la contextualisation des termes coloniaux
function hasColonialTermContext(content: string): boolean {
  const colonialIndicators = [
    /Pourquoi.*pose.*problème/i,
    /origine.*terme/i,
    /exonyme/i,
    /endonyme/i,
    /auto-appellation/i,
    /usage contemporain/i,
    /colonial/i,
    /péjoratif/i,
  ];

  return colonialIndicators.some((regex) => regex.test(content));
}

// Vérifier l'enrichissement des origines et appellations
function hasEnrichedOrigins(content: string): boolean {
  const originIndicators = [
    /Origines anciennes/i,
    /Routes migratoires/i,
    /Période de formation/i,
    /Zones d'établissement/i,
    /Auto-appellation/i,
    /Exonymes/i,
    /Appellations historiques/i,
  ];

  const hasIndicators = originIndicators.some((regex) => regex.test(content));
  if (!hasIndicators) return false;

  // Vérifier qu'il y a du contenu réel (pas juste les titres)
  const originSection = content.match(/#\s*2\.\s*Origines[^#]*/i);
  if (!originSection) return false;

  const meaningfulLines = originSection[0].split("\n").filter((line) => {
    const trimmed = line.trim();
    return (
      trimmed &&
      !trimmed.match(
        /^[-:]?\s*(N\/A|Non applicable|N\/A|A compléter|\.\.\.)$/i
      ) &&
      !trimmed.match(/^#+\s*/) &&
      trimmed.length > 10
    );
  });

  return meaningfulLines.length >= 3;
}

// Validation 1: IDs cohérents
function validateIDs(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  // Charger les CSV pour vérifier la cohérence
  const famillesCSV = loadCSV(
    path.join(AFRIK_ROOT, "famille_linguistique/famille_linguistique.csv")
  );
  const peuplesCSV = loadCSV(
    path.join(PUBLIC_ROOT, "peuple_demographie_globale.csv")
  );
  const paysCSV = loadCSV(path.join(PUBLIC_ROOT, "pays_demographie.csv"));

  const flgIds = new Set(
    famillesCSV.map((row) => row.id_famille).filter(Boolean)
  );
  const pplIds = new Set(
    peuplesCSV.map((row) => row.id_peuple).filter(Boolean)
  );
  const paysIds = new Set(paysCSV.map((row) => row.id_pays).filter(Boolean));

  // Vérifier les familles linguistiques
  const flgFiles = fs
    .readdirSync(path.join(AFRIK_ROOT, "famille_linguistique"))
    .filter((f) => f.startsWith("FLG_") && f.endsWith(".txt"));

  for (const file of flgFiles) {
    const filePath = path.join(AFRIK_ROOT, "famille_linguistique", file);
    const content = fs.readFileSync(filePath, "utf-8");
    const ids = extractIDs(content);
    const expectedId = file.replace(".txt", "");

    if (ids.flg && ids.flg !== expectedId) {
      errors.push(
        `FLG ${file}: ID dans le fichier (${ids.flg}) ne correspond pas au nom du fichier (${expectedId})`
      );
    }

    if (!flgIds.has(expectedId)) {
      warnings.push(
        `FLG ${file}: ID ${expectedId} absent du CSV famille_linguistique.csv`
      );
    }
  }

  // Vérifier les peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");
      const ids = extractIDs(content);
      const expectedId = file.replace(".txt", "");

      // Pour les fichiers macro (avec virgules dans le nom), accepter si l'ID correspond au nom complet
      if (ids.ppl && ids.ppl !== expectedId) {
        // Si le nom du fichier contient des virgules, c'est un fichier macro
        // L'ID doit correspondre exactement au nom du fichier
        if (expectedId.includes(",") && ids.ppl === expectedId) {
          // C'est bon, l'ID correspond au nom complet
        } else if (!expectedId.includes(",")) {
          // Fichier simple, l'ID doit correspondre exactement
          errors.push(
            `PPL ${file}: ID dans le fichier (${ids.ppl}) ne correspond pas au nom du fichier (${expectedId})`
          );
        } else {
          // Fichier macro mais l'ID ne correspond pas
          errors.push(
            `PPL ${file}: ID dans le fichier (${ids.ppl}) ne correspond pas au nom du fichier (${expectedId})`
          );
        }
      }

      if (!pplIds.has(expectedId)) {
        warnings.push(
          `PPL ${file}: ID ${expectedId} absent du CSV peuple_demographie_globale.csv`
        );
      }
    }
  }

  // Vérifier les pays
  const paysFiles = fs
    .readdirSync(path.join(AFRIK_ROOT, "pays"))
    .filter((f) => f.endsWith(".txt"));

  for (const file of paysFiles) {
    const filePath = path.join(AFRIK_ROOT, "pays", file);
    const content = fs.readFileSync(filePath, "utf-8");
    const ids = extractIDs(content);
    const expectedId = file.replace(".txt", "").toUpperCase();

    if (ids.pays && ids.pays !== expectedId) {
      errors.push(
        `Pays ${file}: ID dans le fichier (${ids.pays}) ne correspond pas au nom du fichier (${expectedId})`
      );
    }

    if (!paysIds.has(expectedId)) {
      warnings.push(
        `Pays ${file}: ID ${expectedId} absent du CSV pays_demographie.csv`
      );
    }
  }

  results.push({
    category: "IDs cohérents",
    status:
      errors.length > 0 ? "error" : warnings.length > 0 ? "warning" : "success",
    message:
      errors.length > 0
        ? `${errors.length} erreur(s) trouvée(s)`
        : warnings.length > 0
          ? `${warnings.length} avertissement(s) trouvé(s)`
          : "Tous les IDs sont cohérents",
    details: [...errors, ...warnings],
  });

  return results;
}

// Validation 2: Langue → famille linguistique
function validateLanguageFamily(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const errors: string[] = [];

  const famillesCSV = loadCSV(
    path.join(AFRIK_ROOT, "famille_linguistique/famille_linguistique.csv")
  );

  // Créer un index langue → famille
  const langueToFamille = new Map<string, string>();
  for (const row of famillesCSV) {
    if (row.code_iso && row.id_famille) {
      langueToFamille.set(row.code_iso.toLowerCase(), row.id_famille);
    }
  }

  // Vérifier dans les fichiers peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");
      const ids = extractIDs(content);

      if (ids.iso && ids.flg) {
        const expectedFamille = langueToFamille.get(ids.iso);
        if (expectedFamille && expectedFamille !== ids.flg) {
          errors.push(
            `PPL ${file}: Langue ${ids.iso} devrait être dans ${expectedFamille}, mais fichier indique ${ids.flg}`
          );
        }
      }
    }
  }

  results.push({
    category: "Langue → famille linguistique",
    status: errors.length > 0 ? "error" : "success",
    message:
      errors.length > 0
        ? `${errors.length} incohérence(s) trouvée(s)`
        : "Toutes les langues sont correctement liées à leur famille linguistique",
    details: errors,
  });

  return results;
}

// Validation 3: Peuple → pays
function validatePeuplePays(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];

  const paysCSV = loadCSV(path.join(PUBLIC_ROOT, "pays_demographie.csv"));
  const paysIds = new Set(paysCSV.map((row) => row.id_pays).filter(Boolean));

  // Acronymes d'organisations et autres codes à exclure (faux positifs)
  const excludedCodes = new Set([
    // Organisations internationales
    "ISO", // ISO 639-3
    "CIA", // CIA World Factbook
    "SIL", // SIL Ethnologue
    "ONU", // Organisation des Nations Unies
    "UNFPA", // Fonds des Nations Unies pour la population (mais c'est 5 lettres)
    "UNHCR", // Haut Commissariat des Nations Unies (mais c'est 5 lettres)
    "IDP", // Internally Displaced Persons
    "CSV", // Comma-Separated Values (format de fichier)

    // Codes pays obsolètes ou non-ISO
    "RCA", // République Centrafricaine (code obsolète, le code ISO est CAF)
    "RDC", // République Démocratique du Congo (code obsolète, le code ISO est COD)
    "DRC", // Democratic Republic of Congo (code obsolète, le code ISO est COD)
    "CAR", // Central African Republic (code obsolète, le code ISO est CAF)

    // Territoires français (pas des pays indépendants)
    "MYT", // Mayotte
    "REU", // La Réunion
    "TOM", // Territoires d'Outre-Mer (terme historique)

    // Pays non-africains
    "USA", // États-Unis
    "UK", // Royaume-Uni (mais c'est 2 lettres)
    "EU", // Union Européenne (mais c'est 2 lettres)
    "OMN", // Oman

    // Abréviations politiques/organisationnelles (Algérie)
    "FLN", // Front de Libération Nationale
    "FFS", // Front des Forces Socialistes
    "ALN", // Armée de Libération Nationale
    "MAK", // Mouvement pour l'Autonomie de la Kabylie
    "PUF", // Parti (abréviation)
    "MCB", // Mouvement (abréviation)
    "HCA", // Haut Commissariat (abréviation)
    "BNF", // (abréviation)
    "ONS", // Office National des Statistiques (Algérie)
    "ADN", // (abréviation)
    "III", // (abréviation)

    // Autres abréviations
    "AOF", // Afrique-Occidentale Française (terme historique)
    "UPC", // Union des Populations du Cameroun / abréviations diverses
    "FCT", // Federal Capital Territory (Nigeria, pas un pays)
    "CSA", // (abréviation)
    "LRA", // Lord's Resistance Army (groupe armé, pas un pays)

    // Préfixes AFRIK
    "FLG", // Famille Linguistique (préfixe)
    "PPL", // Peuple (préfixe)
    "ID", // Identifiant (mais c'est 2 lettres)
  ]);

  // Vérifier dans les fichiers peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");

      // Extraire les codes pays mentionnés avec un contexte plus précis
      // Chercher dans des sections spécifiques : "Pays actuels", "Identifiant pays", "Répartition par pays", etc.
      const paysMentionnes = new Set<string>();

      // 1. Chercher dans la section "Identifiant pays"
      const identifiantPaysMatch = content.match(
        /Identifiant pays.*?:\s*([A-Z]{3})/i
      );
      if (identifiantPaysMatch) {
        paysMentionnes.add(identifiantPaysMatch[1]);
      }

      // 2. Chercher dans "Pays actuels" ou "Répartition par pays"
      const paysActuelsSection = content.match(
        /(?:Pays actuels|Répartition par pays|Répartition géographique)[^#]*/i
      );
      if (paysActuelsSection) {
        const codesInSection =
          paysActuelsSection[0].matchAll(/\b([A-Z]{3})\b/g);
        for (const match of codesInSection) {
          const code = match[1];
          if (!excludedCodes.has(code) && code.length === 3) {
            paysMentionnes.add(code);
          }
        }
      }

      // 3. Chercher dans les listes de pays (format " - Pays : CODE" ou "Pays : CODE")
      const paysListMatches = content.matchAll(
        /(?:^|\n)\s*[-•]\s*(?:[^:]*:)?\s*([A-Z]{3})\b/gm
      );
      for (const match of paysListMatches) {
        const code = match[1];
        if (!excludedCodes.has(code) && code.length === 3) {
          // Vérifier que ce n'est pas dans un contexte d'organisation
          const context = match[0].toLowerCase();
          if (
            !context.includes("iso") &&
            !context.includes("cia") &&
            !context.includes("sil") &&
            !context.includes("onu") &&
            !context.includes("factbook") &&
            !context.includes("ethnologue")
          ) {
            paysMentionnes.add(code);
          }
        }
      }

      // 4. Chercher les codes pays isolés (hors contexte d'organisation)
      // Format: "CODE" ou "CODE," ou "CODE)" ou "CODE." suivi d'un espace ou fin de ligne
      const isolatedCodes = content.matchAll(/\b([A-Z]{3})\b(?=[\s,.)\n]|$)/g);
      for (const match of isolatedCodes) {
        const code = match[1];
        const matchIndex = match.index || 0;
        const beforeContext = content
          .substring(Math.max(0, matchIndex - 20), matchIndex)
          .toLowerCase();
        const afterContext = content
          .substring(matchIndex + 3, Math.min(content.length, matchIndex + 23))
          .toLowerCase();

        // Exclure si c'est dans un contexte d'organisation
        if (
          excludedCodes.has(code) ||
          beforeContext.includes("iso 639") ||
          beforeContext.includes("cia world") ||
          beforeContext.includes("sil ethnologue") ||
          beforeContext.includes("onu") ||
          afterContext.includes("factbook") ||
          afterContext.includes("ethnologue") ||
          afterContext.includes("639-3")
        ) {
          continue;
        }

        // Ne garder que les codes qui ressemblent à des codes pays (pas dans des phrases)
        if (code.length === 3 && !excludedCodes.has(code)) {
          paysMentionnes.add(code);
        }
      }

      // Vérifier que les codes pays existent
      for (const code of paysMentionnes) {
        if (!paysIds.has(code)) {
          warnings.push(
            `PPL ${file}: Code pays ${code} mentionné mais absent du CSV pays_demographie.csv`
          );
        }
      }
    }
  }

  results.push({
    category: "Peuple → pays",
    status:
      errors.length > 0 ? "error" : warnings.length > 0 ? "warning" : "success",
    message:
      errors.length > 0
        ? `${errors.length} erreur(s) trouvée(s)`
        : warnings.length > 0
          ? `${warnings.length} avertissement(s) trouvé(s)`
          : "Tous les peuples sont correctement liés aux pays",
    details: [...errors, ...warnings],
  });

  return results;
}

// Validation 4: Termes coloniaux contextualisés
function validateColonialTerms(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const filesWithoutContext: string[] = [];

  // Vérifier les familles linguistiques
  const flgFiles = fs
    .readdirSync(path.join(AFRIK_ROOT, "famille_linguistique"))
    .filter((f) => f.startsWith("FLG_") && f.endsWith(".txt"));

  for (const file of flgFiles) {
    const filePath = path.join(AFRIK_ROOT, "famille_linguistique", file);
    const content = fs.readFileSync(filePath, "utf-8");

    // Vérifier si le fichier mentionne des termes coloniaux
    const hasColonialTerms =
      /(exonyme|colonial|péjoratif|appellation.*historique)/i.test(content);

    if (hasColonialTerms && !hasColonialTermContext(content)) {
      filesWithoutContext.push(`FLG ${file}`);
    }
  }

  // Vérifier les peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");

      const hasColonialTerms =
        /(exonyme|colonial|péjoratif|appellation.*historique)/i.test(content);

      if (hasColonialTerms && !hasColonialTermContext(content)) {
        filesWithoutContext.push(`PPL ${file}`);
      }
    }
  }

  results.push({
    category: "Termes coloniaux contextualisés",
    status: filesWithoutContext.length > 0 ? "warning" : "success",
    message:
      filesWithoutContext.length > 0
        ? `${filesWithoutContext.length} fichier(s) avec termes coloniaux non contextualisés`
        : "Tous les termes coloniaux sont correctement contextualisés",
    details: filesWithoutContext,
  });

  return results;
}

// Validation 5: Sections TXT complètes
function validateCompleteSections(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const incompleteFiles: string[] = [];

  const requiredSections = {
    famille_linguistique: [
      "Informations générales",
      "Peuples associés",
      "Caractéristiques linguistiques",
      "Histoire et origines",
      "Répartition géographique",
      "Sources",
    ],
    peuple: [
      "Nom du peuple",
      "Origines, migrations et formation du peuple",
      "Organisation et structure interne",
      "Langues et sous-familles",
      "Culture, rites et traditions",
      "Rôle historique",
      "Démographie globale",
      "Sources",
    ],
    pays: [
      "Nom du pays",
      "Appellations historiques",
      "Civilisations, royaumes",
      "Peuples majeurs",
      "Culture, modes de vie",
      "Faits historiques",
      "Sources",
    ],
  };

  // Vérifier les familles linguistiques
  const flgFiles = fs
    .readdirSync(path.join(AFRIK_ROOT, "famille_linguistique"))
    .filter((f) => f.startsWith("FLG_") && f.endsWith(".txt"));

  for (const file of flgFiles) {
    const filePath = path.join(AFRIK_ROOT, "famille_linguistique", file);
    const content = fs.readFileSync(filePath, "utf-8");

    const missingSections = requiredSections.famille_linguistique.filter(
      (section) => !isSectionComplete(content, section)
    );

    if (missingSections.length > 0) {
      incompleteFiles.push(
        `FLG ${file}: sections manquantes/incomplètes: ${missingSections.join(", ")}`
      );
    }
  }

  // Vérifier les peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");

      const missingSections = requiredSections.peuple.filter(
        (section) => !isSectionComplete(content, section)
      );

      if (missingSections.length > 0) {
        incompleteFiles.push(
          `PPL ${file}: sections manquantes/incomplètes: ${missingSections.join(", ")}`
        );
      }
    }
  }

  // Vérifier les pays
  const paysFiles = fs
    .readdirSync(path.join(AFRIK_ROOT, "pays"))
    .filter((f) => f.endsWith(".txt"));

  for (const file of paysFiles) {
    const filePath = path.join(AFRIK_ROOT, "pays", file);
    const content = fs.readFileSync(filePath, "utf-8");

    const missingSections = requiredSections.pays.filter(
      (section) => !isSectionComplete(content, section)
    );

    if (missingSections.length > 0) {
      incompleteFiles.push(
        `Pays ${file}: sections manquantes/incomplètes: ${missingSections.join(", ")}`
      );
    }
  }

  results.push({
    category: "Sections TXT complètes",
    status: incompleteFiles.length > 0 ? "warning" : "success",
    message:
      incompleteFiles.length > 0
        ? `${incompleteFiles.length} fichier(s) avec sections incomplètes`
        : "Toutes les sections sont complètes",
    details: incompleteFiles.slice(0, 50), // Limiter à 50 pour la lisibilité
  });

  return results;
}

// Validation 6: Origines et appellations enrichies
function validateEnrichedOrigins(): LegacyValidationResult[] {
  const results: LegacyValidationResult[] = [];
  const notEnriched: string[] = [];

  // Vérifier les peuples
  const peuplesDirs = fs
    .readdirSync(path.join(AFRIK_ROOT, "peuples"), { withFileTypes: true })
    .filter((dirent) => dirent.isDirectory());

  for (const dir of peuplesDirs) {
    const pplFiles = fs
      .readdirSync(path.join(AFRIK_ROOT, "peuples", dir.name))
      .filter((f) => f.startsWith("PPL_") && f.endsWith(".txt"));

    for (const file of pplFiles) {
      const filePath = path.join(AFRIK_ROOT, "peuples", dir.name, file);
      const content = fs.readFileSync(filePath, "utf-8");

      if (!hasEnrichedOrigins(content)) {
        notEnriched.push(`PPL ${file}`);
      }
    }
  }

  results.push({
    category: "Origines et appellations enrichies",
    status: notEnriched.length > 0 ? "warning" : "success",
    message:
      notEnriched.length > 0
        ? `${notEnriched.length} fichier(s) peuple avec origines/appellations non enrichies`
        : "Toutes les origines et appellations sont enrichies",
    details: notEnriched.slice(0, 50), // Limiter à 50 pour la lisibilité
  });

  return results;
}

// ─── New validation functions (FR26-FR31) ────────────────────────────────────

/** Collect all PPL JSON files under peuples/, returning {flgFolder, file, fullPath} */
function collectPplFiles(
  datasetRoot: string
): Array<{ flgFolder: string; file: string; fullPath: string }> {
  const peuplesDir = path.join(datasetRoot, "peuples");
  if (!fs.existsSync(peuplesDir)) return [];

  const results: Array<{ flgFolder: string; file: string; fullPath: string }> =
    [];
  const entries = fs.readdirSync(peuplesDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const subDir = path.join(peuplesDir, entry.name);
    const jsonFiles = fs.readdirSync(subDir).filter((f) => f.endsWith(".json"));
    for (const file of jsonFiles) {
      results.push({
        flgFolder: entry.name,
        file,
        fullPath: path.join(subDir, file),
      });
    }
  }
  return results;
}

/** Return the set of FLG ids that have a corresponding JSON file */
function loadFlgIds(datasetRoot: string): Set<string> {
  const flgDir = path.join(datasetRoot, "famille_linguistique");
  if (!fs.existsSync(flgDir)) return new Set();
  return new Set(
    fs
      .readdirSync(flgDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => path.basename(f, ".json"))
  );
}

/**
 * FR26 – Every FLG subdirectory in peuples/ must correspond to an existing FLG JSON file.
 */
export function checkFlgFolderMatch(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const peuplesDir = path.join(datasetRoot, "peuples");
  if (!fs.existsSync(peuplesDir)) {
    return { ok: true, errors: [], warnings: [] };
  }

  const flgIds = loadFlgIds(datasetRoot);
  const subDirs = fs
    .readdirSync(peuplesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.startsWith("FLG_"))
    .map((d) => d.name);

  for (const dir of subDirs) {
    if (!flgIds.has(dir)) {
      errors.push(
        `peuples/${dir}: no matching FLG JSON file in famille_linguistique/`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR26 – A people fiche is filed under the family its `languageFamilyId` names.
 *
 * The field is what the database, the API, search and the quiz read; the folder
 * is only where a curator looks. With nothing comparing them, one could be
 * edited without the other — which is how PPL_ATTIE's field was "corrected" to
 * match a wrong folder in v2.0.0, and how 54 Kwa fiches came to sit under two
 * families that are not theirs.
 */
export function checkPeopleFolderMatchesFamily(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { flgFolder, file, fullPath } of collectPplFiles(datasetRoot)) {
    let languageFamilyId: unknown;
    try {
      languageFamilyId = JSON.parse(
        fs.readFileSync(fullPath, "utf-8")
      ).languageFamilyId;
    } catch {
      continue; // parse failures are surfaced by FR27/other checks
    }
    if (languageFamilyId !== flgFolder) {
      errors.push(
        `peuples/${flgFolder}/${file}: filed under ${flgFolder} but languageFamilyId is ${String(languageFamilyId ?? "missing")}`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR27 – No two PPL JSON files may share the same `id` field.
 */
export function checkPplDuplicates(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const seen = new Map<string, string>(); // id → first file path

  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    let data: { id?: string };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${fullPath}: could not parse JSON`);
      continue;
    }
    if (!data.id) continue;
    if (seen.has(data.id)) {
      errors.push(
        `Duplicate PPL id "${data.id}" in ${fullPath} (first seen in ${seen.get(data.id)})`
      );
    } else {
      seen.set(data.id, fullPath);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * The adjudication ledger of people identifiers that no longer exist as fiches.
 *
 * It sits at the corpus root, not under `peuples/`: every walker of that
 * directory — `collectPplFiles`, the people loader, the classification-status
 * contract suite — reads whatever `.json` it finds there and would parse the
 * ledger as a fiche. The `_` prefix marks it as a curator worksheet, the way
 * the others are.
 */
export const RETIRED_IDENTIFIERS_LEDGER = "_retired-identifiers.json";

const RETIREMENT_DECISIONS = new Set([
  "merged",
  "renamed",
  "kept-distinct",
  "withdrawn",
]);

interface RetiredIdentifierEntry {
  decision?: unknown;
  retiredId?: unknown;
  successorId?: unknown;
  reason?: unknown;
  decidedOn?: unknown;
}

function loadRetiredIdentifiers(datasetRoot: string): {
  entries: RetiredIdentifierEntry[];
  error: string | null;
} {
  const ledgerPath = path.join(datasetRoot, RETIRED_IDENTIFIERS_LEDGER);
  if (!fs.existsSync(ledgerPath)) return { entries: [], error: null };
  try {
    const parsed = JSON.parse(fs.readFileSync(ledgerPath, "utf-8"));
    if (!Array.isArray(parsed)) {
      return {
        entries: [],
        error: `${RETIRED_IDENTIFIERS_LEDGER}: must be an array of decisions`,
      };
    }
    return { entries: parsed as RetiredIdentifierEntry[], error: null };
  } catch (err) {
    return {
      entries: [],
      error: `${RETIRED_IDENTIFIERS_LEDGER}: could not parse JSON (${String(err)})`,
    };
  }
}

/**
 * retired id → successor id, for the ledger's merged and renamed entries. A
 * withdrawn id has no successor and so no redirect: it is left to answer 404.
 */
function retiredSuccessors(datasetRoot: string): Map<string, string> {
  const successors = new Map<string, string>();
  for (const entry of loadRetiredIdentifiers(datasetRoot).entries) {
    if (
      (entry.decision === "merged" || entry.decision === "renamed") &&
      typeof entry.retiredId === "string" &&
      typeof entry.successorId === "string"
    ) {
      successors.set(entry.retiredId, entry.successorId);
    }
  }
  return successors;
}

function existingPeopleIds(datasetRoot: string): Set<string> {
  return new Set(
    collectPplFiles(datasetRoot).map(({ file }) => path.basename(file, ".json"))
  );
}

interface PeopleReference {
  file: string;
  fieldPath: string;
  peopleId: string;
}

/**
 * Every place a class of the corpus names a people. Listed explicitly rather
 * than found by scanning for `PPL_`-shaped strings: prose mentions and worksheet
 * candidates are not references, and a scan would report them as broken links.
 */
function collectPeopleReferences(datasetRoot: string): PeopleReference[] {
  const references: PeopleReference[] = [];

  const readClass = (
    dir: string,
    visit: (data: Record<string, unknown>, file: string) => void
  ) => {
    const classDir = path.join(datasetRoot, dir);
    if (!fs.existsSync(classDir)) return;
    for (const file of fs.readdirSync(classDir).sort()) {
      // `_`-prefixed files are curator worksheets and `*TEMPLATE*` files are
      // blank models; neither declares a link the corpus relies on.
      if (
        !file.endsWith(".json") ||
        file.startsWith("_") ||
        file.includes("TEMPLATE")
      ) {
        continue;
      }
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(
          fs.readFileSync(path.join(classDir, file), "utf-8")
        ) as Record<string, unknown>;
      } catch {
        continue;
      }
      visit(data, `${dir}/${file}`);
    }
  };

  const push = (file: string, fieldPath: string, peopleId: unknown) => {
    if (typeof peopleId === "string" && peopleId.length > 0) {
      references.push({ file, fieldPath, peopleId });
    }
  };

  const pushEach = (
    file: string,
    fieldPath: string,
    list: unknown,
    key: string
  ) => {
    if (!Array.isArray(list)) return;
    list.forEach((item, index) => {
      const value =
        item && typeof item === "object"
          ? (item as Record<string, unknown>)[key]
          : item;
      push(file, `${fieldPath}[${index}].${key}`, value);
    });
  };

  readClass("pays", (data, file) => {
    const content = (data.content ?? {}) as Record<string, unknown>;
    pushEach(file, "content.majorPeoples", content.majorPeoples, "peopleId");
    const demographics = (content.demographics ?? {}) as Record<
      string,
      unknown
    >;
    pushEach(
      file,
      "content.demographics.peoples",
      demographics.peoples,
      "peopleId"
    );
  });

  readClass("famille_linguistique", (data, file) => {
    const content = (data.content ?? {}) as Record<string, unknown>;
    pushEach(
      file,
      "content.associatedPeoples",
      content.associatedPeoples,
      "peopleId"
    );
  });

  readClass("relations", (data, file) => {
    push(file, "peopleIdA", data.peopleIdA);
    push(file, "peopleIdB", data.peopleIdB);
  });

  readClass("migrations", (data, file) => {
    pushEach(file, "peoplesInvolved", data.peoplesInvolved, "id");
  });

  readClass("patronymes", (data, file) => {
    pushEach(file, "peoples", data.peoples, "peopleId");
  });

  return references;
}

/**
 * FR27 – The retired-identifiers ledger is the only place a merge or rename of
 * a people id is recorded, so it must describe the corpus as it is: a retired
 * id has no fiche, its successor has one and is not itself retired (a redirect
 * lands in one hop), and a kept-distinct pair still has both fiches, so the
 * pair is not re-examined by the next duplicate scan. A withdrawn id is a
 * retirement with no successor (a title, a pejorative umbrella term): it has
 * no fiche and redirects nowhere.
 */
export function checkRetiredIdentifiers(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const { entries, error } = loadRetiredIdentifiers(datasetRoot);
  if (error) return { ok: false, errors: [error], warnings };
  if (entries.length === 0) return { ok: true, errors, warnings };

  const fiches = existingPeopleIds(datasetRoot);
  const retired = new Set<string>();

  entries.forEach((entry, index) => {
    const where = `${RETIRED_IDENTIFIERS_LEDGER}[${index}]`;
    const { decision, retiredId, successorId, reason, decidedOn } = entry;

    if (typeof retiredId !== "string" || !/^PPL_[A-Z0-9_]+$/.test(retiredId)) {
      errors.push(`${where}: retiredId must be a PPL_ identifier`);
      return;
    }
    if (typeof decision !== "string" || !RETIREMENT_DECISIONS.has(decision)) {
      errors.push(
        `${where} (${retiredId}): decision must be merged, renamed, kept-distinct or withdrawn`
      );
    }
    if (typeof reason !== "string" || reason.trim().length < 20) {
      errors.push(`${where} (${retiredId}): a decision needs a written reason`);
    }
    if (
      typeof decidedOn !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(decidedOn)
    ) {
      errors.push(`${where} (${retiredId}): decidedOn must be an ISO date`);
    }

    if (decision === "kept-distinct") {
      if (successorId !== null && successorId !== undefined) {
        errors.push(
          `${where} (${retiredId}): a kept-distinct decision has no successor`
        );
      }
      if (!fiches.has(retiredId)) {
        errors.push(
          `${where}: ${retiredId} is kept distinct but has no fiche file`
        );
      }
      return;
    }

    if (decision === "withdrawn") {
      if (successorId !== null && successorId !== undefined) {
        errors.push(
          `${where} (${retiredId}): a withdrawn decision has no successor`
        );
      }
      if (fiches.has(retiredId)) {
        errors.push(
          `${where}: ${retiredId} is withdrawn but still exists as a fiche file`
        );
      }
      return;
    }

    retired.add(retiredId);
    if (fiches.has(retiredId)) {
      errors.push(
        `${where}: ${retiredId} is retired but still exists as a fiche file`
      );
    }
    if (typeof successorId !== "string") {
      errors.push(
        `${where} (${retiredId}): a ${String(decision)} decision needs a successorId`
      );
      return;
    }
    if (!fiches.has(successorId)) {
      errors.push(
        `${where}: ${retiredId} → ${successorId}, but the successor has no fiche file`
      );
    }
  });

  const successors = retiredSuccessors(datasetRoot);
  for (const [retiredId, successorId] of successors) {
    if (successors.has(successorId)) {
      errors.push(
        `${RETIRED_IDENTIFIERS_LEDGER}: ${retiredId} → ${successorId}, but the successor is itself retired — a redirect must land in one hop`
      );
    }
  }

  for (const { file, fieldPath, peopleId } of collectPeopleReferences(
    datasetRoot
  )) {
    if (successors.has(peopleId)) {
      warnings.push(
        `${file}: ${fieldPath} still names the retired id ${peopleId} — repoint it to ${successors.get(peopleId)}`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR27 – The patronyme ledger drives the same redirects as the people one
 * (next.config.ts) and the same prune, yet nothing checked it: a retired
 * dossier left on disk, or a successor that was never written, only surfaced
 * as a broken redirect or a row the database kept for good.
 */
export function checkRetiredPatronymes(datasetRoot: string): ValidationResult {
  const directory = path.join(datasetRoot, "patronymes");
  const { entries, error } = loadRetiredIdentifiers(directory);
  if (error)
    return { ok: false, errors: [`patronymes/${error}`], warnings: [] };

  const dossiers = new Set(
    fs.existsSync(directory)
      ? fs
          .readdirSync(directory)
          .filter((file) => /^PAT_[A-Z0-9_]+\.json$/.test(file))
          .map((file) => path.basename(file, ".json"))
      : []
  );
  const where = `patronymes/${RETIRED_IDENTIFIERS_LEDGER}`;
  const errors: string[] = [];

  entries.forEach(({ decision, retiredId, successorId }, index) => {
    if (typeof retiredId !== "string" || !/^PAT_[A-Z0-9_]+$/.test(retiredId)) {
      errors.push(`${where}[${index}]: retiredId must be a PAT_ identifier`);
      return;
    }
    if (dossiers.has(retiredId)) {
      errors.push(
        `${where}: ${retiredId} is retired but its dossier is still on disk`
      );
    }
    if (decision === "withdrawn") return;
    if (typeof successorId !== "string" || !dossiers.has(successorId)) {
      errors.push(
        `${where}: ${retiredId} → ${String(successorId)}, but the successor has no dossier`
      );
    }
  });

  const successors = retiredSuccessors(directory);
  for (const [retiredId, successorId] of successors) {
    if (successors.has(successorId)) {
      errors.push(
        `${where}: ${retiredId} → ${successorId}, but the successor is itself retired — a redirect must land in one hop`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

/**
 * FR27 – Every people reference the corpus declares resolves to a fiche, or to
 * a retired id whose successor does. Countries, families, relations, name
 * dossiers, migrations, patronyms and onomastic systems all name peoples, and
 * until this check existed only three of those classes were resolved anywhere,
 * so a country could point at a fiche that had been deleted for months.
 */
export function checkPeopleReferencesResolve(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const fiches = existingPeopleIds(datasetRoot);
  const successors = retiredSuccessors(datasetRoot);

  for (const { file, fieldPath, peopleId } of collectPeopleReferences(
    datasetRoot
  )) {
    if (fiches.has(peopleId)) continue;
    const successorId = successors.get(peopleId);
    if (successorId && fiches.has(successorId)) continue;
    errors.push(
      `${file}: ${fieldPath} names ${peopleId}, which has no fiche and no successor`
    );
  }

  return { ok: errors.length === 0, errors, warnings };
}

const KINGDOM_ENTRY_TYPES = new Set(["polity", "colonial", "modern"]);
const KINGDOM_PRECISIONS = new Set(["year", "century", "approximate"]);
/**
 * The corpus documents polities, not geology. The lower bound matches the one
 * the migration model already enforces, so the two chronologies of the corpus
 * answer to the same horizon.
 */
const EARLIEST_DESCRIBABLE_YEAR = -10000;

/**
 * REQ-148 – A `content.kingdoms[]` entry that carries machine bounds carries
 * well-formed ones.
 *
 * This is deliberately silent about entries with no `timeRange`: whether the
 * corpus *ought* to date a given polity is a question about symmetry, and it is
 * answered by the `chronology-symmetry` editorial rule, which can weigh a
 * country's colonial entries against its precolonial ones. Here the only
 * question is whether what has been written is coherent.
 *
 * The last check is the interesting one. `period` and `timeRange` are two
 * statements about the same entity, and `period` is the one the reader sees, so
 * they may not describe disjoint stretches of time. They are allowed to differ:
 * refining "XIVe siècle" to a sourced 1314 is the intended editorial work, and
 * the intervals still overlap. Only a range with nothing in common with its own
 * label is reported — a transposition, a copy-paste from the entry above.
 */
export function checkKingdomTimeRange(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) return { ok: true, errors, warnings };

  const currentYear = new Date().getFullYear();

  for (const file of fs.readdirSync(paysDir).sort()) {
    if (!file.endsWith(".json") || file.startsWith("_")) continue;
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(
        fs.readFileSync(path.join(paysDir, file), "utf-8")
      ) as Record<string, unknown>;
    } catch {
      warnings.push(`pays/${file}: unreadable, skipped`);
      continue;
    }

    const content = (data.content ?? {}) as Record<string, unknown>;
    const kingdoms = content.kingdoms;
    if (!Array.isArray(kingdoms)) continue;

    kingdoms.forEach((raw, index) => {
      if (!raw || typeof raw !== "object") return;
      const entry = raw as Record<string, unknown>;
      const where = `pays/${file}: content.kingdoms[${index}]`;

      const entryType = entry.entryType;
      if (
        entryType !== undefined &&
        !KINGDOM_ENTRY_TYPES.has(String(entryType))
      ) {
        errors.push(
          `REQ-148: ${where}.entryType is "${String(entryType)}" — expected polity, colonial or modern`
        );
      }

      const range = entry.timeRange;
      if (range === undefined) return;
      if (!range || typeof range !== "object" || Array.isArray(range)) {
        errors.push(`REQ-148: ${where}.timeRange must be an object`);
        return;
      }
      const { startYear, endYear, ongoing, precision, datingNote } =
        range as Record<string, unknown>;

      if (!Number.isInteger(startYear)) {
        errors.push(
          `REQ-148: ${where}.timeRange.startYear must be a whole year`
        );
        return;
      }
      const start = startYear as number;
      if (start < EARLIEST_DESCRIBABLE_YEAR || start > currentYear) {
        errors.push(
          `REQ-148: ${where}.timeRange.startYear ${start} is outside [${EARLIEST_DESCRIBABLE_YEAR}, ${currentYear}]`
        );
      }

      if (ongoing !== undefined && typeof ongoing !== "boolean") {
        errors.push(`REQ-148: ${where}.timeRange.ongoing must be a boolean`);
      }
      if (ongoing === true && endYear !== undefined) {
        errors.push(
          `REQ-148: ${where}.timeRange declares both ongoing and an endYear — an entity that still stands has no end`
        );
      }

      let end: number | null = null;
      if (endYear !== undefined) {
        if (!Number.isInteger(endYear)) {
          errors.push(
            `REQ-148: ${where}.timeRange.endYear must be a whole year`
          );
        } else {
          end = endYear as number;
          if (end < EARLIEST_DESCRIBABLE_YEAR || end > currentYear) {
            errors.push(
              `REQ-148: ${where}.timeRange.endYear ${end} is outside [${EARLIEST_DESCRIBABLE_YEAR}, ${currentYear}]`
            );
          }
          if (end < start) {
            errors.push(
              `REQ-148: ${where}.timeRange ends before it starts (${start} → ${end})`
            );
          }
        }
      } else if (ongoing !== true) {
        errors.push(
          `REQ-148: ${where}.timeRange needs an endYear, or ongoing when the entity still stands`
        );
      }

      if (!KINGDOM_PRECISIONS.has(String(precision))) {
        errors.push(
          `REQ-148: ${where}.timeRange.precision is "${String(precision)}" — expected year, century or approximate`
        );
      }
      if (
        precision === "approximate" &&
        (typeof datingNote !== "string" || datingNote.trim() === "")
      ) {
        errors.push(
          `REQ-148: ${where}.timeRange is approximate and owes a datingNote saying what the bounds smoothed over`
        );
      }

      const label = typeof entry.period === "string" ? entry.period : "";
      const fromLabel = parseKingdomPeriod(label);
      if (!fromLabel) return;
      const labelEnd = fromLabel.ongoing
        ? currentYear
        : (fromLabel.endYear ?? fromLabel.startYear);
      const storedEnd = ongoing === true ? currentYear : (end ?? start);
      const overlaps = start <= labelEnd && fromLabel.startYear <= storedEnd;
      if (!overlaps) {
        errors.push(
          `REQ-148: ${where}.timeRange (${start}…${storedEnd}) shares no time with its own label "${label}"`
        );
      }
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

const WIKIDATA_ID_PATTERN = /^Q[1-9][0-9]*$/;
const GLOTTOCODE_PATTERN = /^[a-z]{4}[0-9]{4}$/;
// ISO_639_3_PATTERN is declared once, near the top of the file, and reused here.

/**
 * ETNI-1414 (DEC-033) – `content.externalIdentifiers` (wikidataId, glottocode,
 * iso639_3) links a people fiche to Wikidata/Glottolog/ISO 639-3 once an
 * editor has confirmed the match. All three fields are optional — most
 * fiches have none yet — but a present field must be well-formed, since a
 * malformed id would silently fail to resolve downstream instead of failing
 * this build.
 */
export function checkExternalIdentifierFormats(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      id?: string;
      content?: {
        externalIdentifiers?: {
          wikidataId?: unknown;
          glottocode?: unknown;
          iso639_3?: unknown;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue; // parse failures are surfaced by FR27/other checks
    }

    const externalIdentifiers = data.content?.externalIdentifiers;
    if (!externalIdentifiers) continue;

    const pplId = data.id ?? fullPath;
    const checks: Array<
      [field: "wikidataId" | "glottocode" | "iso639_3", pattern: RegExp]
    > = [
      ["wikidataId", WIKIDATA_ID_PATTERN],
      ["glottocode", GLOTTOCODE_PATTERN],
      ["iso639_3", ISO_639_3_PATTERN],
    ];

    for (const [field, pattern] of checks) {
      const value = externalIdentifiers[field];
      if (value === undefined) continue;
      if (typeof value !== "string" || !pattern.test(value)) {
        errors.push(
          `${pplId}: externalIdentifiers.${field} "${value}" does not match ${pattern.source}`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * ETNI-1391 – A split people's fiches must agree on their group identity.
 *
 * `content.appellations.peopleGroupId`/`peopleGroupLabel` is the fiche-level
 * opt-in that lets several PPL fiches (e.g. `PPL_FULANI`, `PPL_FULANI_MASSINA`)
 * declare themselves one people, split — grouping is applied at display time
 * from this pair alone (see `src/lib/search/groupPeopleResults.ts`), so a
 * fiche with a stray id, a missing label, or a label that disagrees with its
 * siblings would silently produce either no group or a mislabeled one.
 */
export function checkPeopleGroupConsistency(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const labelsById = new Map<string, Map<string, string[]>>(); // groupId → label → files
  const membersById = new Map<string, string[]>(); // groupId → files

  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      content?: {
        appellations?: { peopleGroupId?: unknown; peopleGroupLabel?: unknown };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue; // parse failures are surfaced by FR27/other checks
    }

    const appellations = data.content?.appellations;
    const peopleGroupId =
      typeof appellations?.peopleGroupId === "string"
        ? appellations.peopleGroupId
        : undefined;
    const peopleGroupLabel =
      typeof appellations?.peopleGroupLabel === "string"
        ? appellations.peopleGroupLabel
        : undefined;

    if (!peopleGroupId && !peopleGroupLabel) continue;

    if (peopleGroupId && !peopleGroupLabel) {
      errors.push(
        `${fullPath}: peopleGroupId "${peopleGroupId}" is set but peopleGroupLabel is missing`
      );
      continue;
    }
    if (!peopleGroupId && peopleGroupLabel) {
      errors.push(
        `${fullPath}: peopleGroupLabel "${peopleGroupLabel}" is set but peopleGroupId is missing`
      );
      continue;
    }

    const id = peopleGroupId as string;
    const label = peopleGroupLabel as string;

    membersById.set(id, [...(membersById.get(id) ?? []), fullPath]);

    const byLabel = labelsById.get(id) ?? new Map<string, string[]>();
    byLabel.set(label, [...(byLabel.get(label) ?? []), fullPath]);
    labelsById.set(id, byLabel);
  }

  for (const [id, byLabel] of labelsById) {
    if (byLabel.size <= 1) continue;
    const labels = [...byLabel.entries()]
      .map(([label, files]) => `"${label}" (${files.join(", ")})`)
      .join(" vs ");
    errors.push(`peopleGroupId "${id}" carries disagreeing labels: ${labels}`);
  }

  for (const [id, files] of membersById) {
    if (files.length === 1) {
      warnings.push(
        `peopleGroupId "${id}" is declared by a single fiche (${files[0]}) — no split to group yet`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

const HISTORICAL_AFFILIATION_TIERS: ReadonlySet<SourceTier> = new Set([
  "official",
  "referenced",
  "unverified",
]);

/**
 * FR111 (REQ-127) – `content.historicalAffiliation` is the field a Creole
 * people fiche carries when it has no defensible linguistic-family
 * affiliation to an African family: Glottolog classifies every creole under
 * the family of its lexifier, never under an African family, so
 * `languageFamilyId` cannot be made to say what this field says instead.
 *
 * The field is optional — most fiches have a defensible `languageFamilyId`
 * and never fill it — but when present it must stand on its own evidence:
 * a non-empty `description` and at least one explicitly tiered source,
 * independently of the fiche's other `sources`. This never reads or writes
 * `languageFamilyId`, matching the AC that the two fields never interact.
 */
export function checkHistoricalAffiliationModel(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { file, fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      content?: {
        historicalAffiliation?: {
          description?: unknown;
          sources?: unknown;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue; // parse failures are surfaced by FR27/other checks
    }

    const affiliation = data.content?.historicalAffiliation;
    if (!affiliation) continue;

    if (
      typeof affiliation.description !== "string" ||
      !affiliation.description.trim()
    ) {
      errors.push(
        `FR111: ${file}: content.historicalAffiliation.description is missing or empty`
      );
    }

    const sources = Array.isArray(affiliation.sources)
      ? affiliation.sources
      : [];
    if (sources.length === 0) {
      errors.push(
        `FR111: ${file}: content.historicalAffiliation.sources must cite at least one source, sourced and tiered independently of the fiche's other sources`
      );
    }

    sources.forEach((source, i) => {
      const tier = (source as { tier?: unknown })?.tier;
      if (
        typeof tier !== "string" ||
        !HISTORICAL_AFFILIATION_TIERS.has(tier as SourceTier)
      ) {
        errors.push(
          `FR111: ${file}: content.historicalAffiliation.sources[${i}] carries no valid tier (official | referenced | unverified)`
        );
      }
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * The 54 UN-recognised sovereign African states, ISO 3166-1 alpha-3. This is
 * the geographic boundary for FR28/FR28-strict (REQ-131, supersedes REQ-028):
 * corpus extension beyond Africa is expected to add non-African country
 * fiches under pays/, and a declared presence there carries no demographic
 * completeness obligation — the pays/ directory today happens to hold
 * exactly these 54, but that is a fact about the current corpus, not a rule
 * this check should rely on.
 */
export const AFRICAN_REFERENCE_COUNTRY_CODES: ReadonlySet<string> = new Set([
  "AGO",
  "BDI",
  "BEN",
  "BFA",
  "BWA",
  "CAF",
  "CIV",
  "CMR",
  "COD",
  "COG",
  "COM",
  "CPV",
  "DJI",
  "DZA",
  "EGY",
  "ERI",
  "ETH",
  "GAB",
  "GHA",
  "GIN",
  "GMB",
  "GNB",
  "GNQ",
  "KEN",
  "LBR",
  "LBY",
  "LSO",
  "MAR",
  "MDG",
  "MLI",
  "MOZ",
  "MRT",
  "MUS",
  "MWI",
  "NAM",
  "NER",
  "NGA",
  "RWA",
  "SDN",
  "SEN",
  "SLE",
  "SOM",
  "SSD",
  "STP",
  "SWZ",
  "SYC",
  "TCD",
  "TGO",
  "TUN",
  "TZA",
  "UGA",
  "ZAF",
  "ZMB",
  "ZWE",
]);

/**
 * FR28 – For each pays JSON in the African reference set, the sum of
 * peoples[].percentageInCountry is reported when it leaves [95, 105].
 *
 * DEC-055 (REQ-170): a breakdown that misses 100 % is published and the country
 * fiche says it is estimated or incomplete, so this band warns and never fails
 * a merge. The narrower target band is checkPopulationSumsStrict.
 *
 * Scope (REQ-131): a pays JSON whose id falls outside
 * AFRICAN_REFERENCE_COUNTRY_CODES carries no completeness obligation and is
 * skipped entirely.
 */
export function checkPopulationSums(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) {
    return { ok: true, errors: [], warnings: [] };
  }

  const jsonFiles = fs.readdirSync(paysDir).filter((f) => f.endsWith(".json"));
  for (const file of jsonFiles) {
    const fullPath = path.join(paysDir, file);
    let data: {
      id?: string;
      content?: {
        demographics?: {
          peoples?: Array<{ percentageInCountry?: number }>;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const countryId = data.id ?? path.basename(file, ".json");
    if (!AFRICAN_REFERENCE_COUNTRY_CODES.has(countryId)) continue;

    const peoples = data?.content?.demographics?.peoples;
    if (!peoples || peoples.length === 0) continue;

    const sum = peoples.reduce(
      (acc, p) => acc + (p.percentageInCountry ?? 0),
      0
    );
    if (sum < 95 || sum > 105) {
      warnings.push(
        `${countryId}: population percentages sum to ${sum.toFixed(2)}% (expected 95–105%) — the fiche shows its breakdown as estimated or incomplete`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR28-strict – Doctrinal target band [99, 101].
 *
 * Reports a pays JSON whose peoples[].percentageInCountry sum falls outside
 * [99, 101]. It failed the build once the corpus landed inside the band;
 * DEC-055 (REQ-170) turned it back into a warning, because a partial figure
 * that says it is partial is worth more to a reader than no figure.
 *
 * Scope (REQ-131): same African reference set as checkPopulationSums — a
 * pays JSON outside it carries no completeness obligation and is skipped.
 */
export function checkPopulationSumsStrict(
  datasetRoot: string
): ValidationResult {
  const warnings: string[] = [];

  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) {
    return { ok: true, errors: [], warnings: [] };
  }

  const jsonFiles = fs.readdirSync(paysDir).filter((f) => f.endsWith(".json"));
  for (const file of jsonFiles) {
    const fullPath = path.join(paysDir, file);
    let data: {
      id?: string;
      content?: {
        demographics?: {
          peoples?: Array<{ percentageInCountry?: number }>;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      // FR28 already reports parse failures; stay silent here to avoid duplicates.
      continue;
    }

    const countryId = data.id ?? path.basename(file, ".json");
    if (!AFRICAN_REFERENCE_COUNTRY_CODES.has(countryId)) continue;

    const peoples = data?.content?.demographics?.peoples;
    if (!peoples || peoples.length === 0) continue;

    const sum = peoples.reduce(
      (acc, p) => acc + (p.percentageInCountry ?? 0),
      0
    );
    if (sum < 99 || sum > 101) {
      warnings.push(
        `${countryId}: population percentages sum to ${sum.toFixed(2)}% (strict target 99–101%)`
      );
    }
  }

  return { ok: true, errors: [], warnings };
}

/**
 * FR28-declared – Every country of the African reference set must declare an
 * ethnic split at all.
 *
 * FR28 and FR28-strict weigh the *sum* of the declared shares, so they have
 * nothing to weigh when a fiche declares none, and both skip an empty list.
 * A fiche stating no split therefore had no wrong sum and passed in silence —
 * which is how MDG reached the reader showing its national total above an
 * empty chapter. The absence is the finding; this check is what states it —
 * as a warning since DEC-055 (REQ-170), like the two sum bands.
 *
 * Scope (REQ-131): same African reference set as checkPopulationSums.
 */
export function checkPopulationSplitDeclared(
  datasetRoot: string
): ValidationResult {
  const warnings: string[] = [];

  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) {
    return { ok: true, errors: [], warnings: [] };
  }

  const jsonFiles = fs.readdirSync(paysDir).filter((f) => f.endsWith(".json"));
  for (const file of jsonFiles) {
    const fullPath = path.join(paysDir, file);
    let data: {
      id?: string;
      content?: {
        demographics?: {
          peoples?: unknown[];
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      // FR28 already reports parse failures; stay silent here to avoid duplicates.
      continue;
    }

    const countryId = data.id ?? path.basename(file, ".json");
    if (!AFRICAN_REFERENCE_COUNTRY_CODES.has(countryId)) continue;

    const peoples = data?.content?.demographics?.peoples;
    if (!peoples || peoples.length === 0) {
      warnings.push(
        `${countryId}: content.demographics.peoples declares no people — the fiche publishes its national total above an empty chapter; state the split, or record why it is unavailable`
      );
    }
  }

  return { ok: true, errors: [], warnings };
}

/**
 * FR29 – ISO code validity:
 *   - content.languages.isoCodes entries must match /^[a-z]{3}$/ (ISO 639-3)
 *   - content.demography.distributionByCountry[].country must match /^[A-Z]{3}$/ (ISO 3166-1 α-3)
 */
export function checkIsoValidity(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const iso3166Regex = /^[A-Z]{3}$/;

  for (const { file, fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      content?: {
        languages?: { isoCodes?: unknown[] };
        demography?: {
          distributionByCountry?: Array<{ country?: unknown }>;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    // Check ISO 639-3 language codes
    const isoCodes = data?.content?.languages?.isoCodes ?? [];
    for (const code of isoCodes) {
      if (typeof code !== "string" || !ISO_639_3_PATTERN.test(code)) {
        errors.push(
          `${file}: invalid ISO 639-3 language code "${code}" (expected 3 lowercase letters)`
        );
      }
    }

    // Check ISO 3166-1 α-3 country codes
    const distribution = data?.content?.demography?.distributionByCountry ?? [];
    for (const entry of distribution) {
      const country = (entry as { country?: unknown }).country;
      if (typeof country !== "string" || !iso3166Regex.test(country)) {
        errors.push(
          `${file}: invalid ISO 3166-1 α-3 country code "${country}" (expected 3 uppercase letters)`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Countries outside the atlas's Africa scope that the corpus legitimately
 * cites, as declared diaspora presences. They are not drawn — the admin-0
 * asset is Africa-only — but they are real, and the fiche counts them in its
 * total population.
 *
 * The list is explicit so that adding one is a deliberate act. FR29 only ever
 * checked that a code was three uppercase letters, which is how "GBN" stood in
 * for Gabon on PPL_IGBO for as long as the fiche existed: well-formed,
 * meaningless, and silently undrawable.
 *
 * This governs what a fiche may *declare*. It is deliberately not wired into
 * the patronyme loader: `afrik_countries` holds the 54 African countries, so a
 * structural link to an off-map code has no row to point at, and accepting one
 * at preflight would only move the failure into the middle of the write.
 */
export const OFF_MAP_COUNTRIES = new Set([
  "AUS",
  "BLZ",
  "BRA",
  "CAN",
  "COL",
  "ESP",
  "FRA",
  "GBR",
  "GLP",
  "GTM",
  "GUF",
  "HND",
  "HTI",
  "JAM",
  "NIC",
  "NLD",
  "OMN",
  "PRT",
  "SUR",
  "USA",
  "YEM",
]);

/**
 * Every declared country either resolves to admin-0 geometry — through the
 * same resolver the globe uses, aliases included — or is a declared off-map
 * presence. Anything else is a data defect, not a rendering limitation.
 */
export function checkCountryCodesResolve(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { file, fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      content?: {
        demography?: {
          distributionByCountry?: Array<{ country?: unknown }>;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const distribution = data?.content?.demography?.distributionByCountry ?? [];
    for (const entry of distribution) {
      const country = entry?.country;
      if (typeof country !== "string") continue;
      if (OFF_MAP_COUNTRIES.has(country)) continue;
      if (getAdmin0Rings(country)) continue;

      errors.push(
        `${file}: country "${country}" resolves to no admin-0 geometry and is ` +
          `not a declared off-map presence — fix the code, add the geometry, ` +
          `or add it to OFF_MAP_COUNTRIES`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/** Collect all FLG_*.json files under famille_linguistique/, returning {file, fullPath} */
function collectFlgFiles(
  datasetRoot: string
): Array<{ file: string; fullPath: string }> {
  const flgDir = path.join(datasetRoot, "famille_linguistique");
  if (!fs.existsSync(flgDir)) return [];

  return fs
    .readdirSync(flgDir)
    .filter((f) => f.startsWith("FLG_") && f.endsWith(".json"))
    .map((file) => ({ file, fullPath: path.join(flgDir, file) }));
}

/**
 * FR90 – Family structural completeness:
 *   - content.generalInfo.branches must be a non-empty array of non-empty strings.
 *   - content.distribution.distributionByCountry must be a non-empty object whose
 *     keys are valid ISO 3166-1 α-3 codes and whose values are positive numbers.
 *
 * A language family is a top-level AFRIK entity: a fiche that declares neither its
 * internal branches nor where it is spoken can only ever show a reconstruction
 * (ETNI-1289). REQ-119 already renders an empty value as "missing" in the UI; this
 * check turns that same gap into a build-time gate so it cannot silently return.
 */
export function checkFamilyStructuralCompleteness(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const iso3166Regex = /^[A-Z]{3}$/;

  for (const { file, fullPath } of collectFlgFiles(datasetRoot)) {
    let data: {
      content?: {
        generalInfo?: { branches?: unknown };
        distribution?: { distributionByCountry?: unknown };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const branches = data?.content?.generalInfo?.branches;
    if (
      !Array.isArray(branches) ||
      branches.length === 0 ||
      branches.some((b) => typeof b !== "string" || b.trim() === "")
    ) {
      errors.push(
        `${file}: content.generalInfo.branches must be a non-empty array of non-empty strings`
      );
    }

    const distribution = data?.content?.distribution?.distributionByCountry;
    if (
      !distribution ||
      typeof distribution !== "object" ||
      Array.isArray(distribution) ||
      Object.keys(distribution).length === 0
    ) {
      errors.push(
        `${file}: content.distribution.distributionByCountry must be a non-empty object`
      );
      continue;
    }

    for (const [country, speakers] of Object.entries(
      distribution as Record<string, unknown>
    )) {
      if (!iso3166Regex.test(country)) {
        errors.push(
          `${file}: content.distribution.distributionByCountry has invalid ISO 3166-1 α-3 country code "${country}"`
        );
      }
      if (typeof speakers !== "number" || speakers <= 0) {
        errors.push(
          `${file}: content.distribution.distributionByCountry["${country}"] must be a positive number`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

function collectJsonFiles(root: string): string[] {
  if (!fs.existsSync(root)) return [];

  const files: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const fullPath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      files.push(fullPath);
    }
  }
  return files;
}

function sourceUrls(value: unknown): string[] {
  if (typeof value !== "string") return [];
  return value.match(/https?:\/\/[^\s)\]}>\",]+/g) ?? [];
}

/**
 * Reports how a citation will be labelled. Nothing here is an error: under the
 * source doctrine a weak source is published and tiered `unverified`, and the
 * fiche's confidence follows from the tiers it rests on. The blocking gate is
 * "every source carries a tier", which W2-P3 ratchets as the corpus is
 * classified — not "this source is not good enough".
 */
function checkSourceTier(
  file: string,
  sourcePath: string,
  sourceValue: unknown,
  warnings: string[]
) {
  const urls = sourceUrls(sourceValue);
  if (urls.length === 0) {
    warnings.push(
      `${file}: ${sourcePath} carries no URL, so it cannot be tiered from the catalogue`
    );
    return;
  }

  for (const url of urls) {
    const outcome = evaluateSourceUrl(url);
    if (outcome.tier !== "unverified") continue;

    warnings.push(
      `${file}: ${sourcePath} cites \"${outcome.key}\", which publishes at tier unverified`
    );
  }
}

function checkSourcesInValue(
  file: string,
  value: unknown,
  valuePath: string,
  warnings: string[]
) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      checkSourcesInValue(file, item, `${valuePath}[${index}]`, warnings);
    });
    return;
  }

  if (!value || typeof value !== "object") return;

  for (const [key, child] of Object.entries(value)) {
    const childPath = valuePath ? `${valuePath}.${key}` : key;
    if (key === "sources" && Array.isArray(child)) {
      child.forEach((source, index) => {
        const sourcePath = `${childPath}[${index}]`;
        if (typeof source === "string") {
          checkSourceTier(file, sourcePath, source, warnings);
          return;
        }

        if (source && typeof source === "object") {
          const record = source as { url?: unknown; reference?: unknown };
          checkSourceTier(
            file,
            sourcePath,
            typeof record.url === "string" ? record.url : record.reference,
            warnings
          );
          return;
        }

        checkSourceTier(file, sourcePath, source, warnings);
      });
    }
    checkSourcesInValue(file, child, childPath, warnings);
  }
}

function loadLanguageCsv(datasetRoot: string): {
  rows: LanguageCsvRow[];
  error?: string;
} {
  const csvPath = path.join(
    datasetRoot,
    "famille_linguistique",
    "langue_par_famille.csv"
  );

  if (!fs.existsSync(csvPath)) {
    return {
      rows: [],
      error: `FR52: language CSV not found at ${csvPath}`,
    };
  }

  try {
    const rows: LanguageCsvRow[] = parse(fs.readFileSync(csvPath, "utf-8"), {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    return { rows };
  } catch {
    return {
      rows: [],
      error: `FR52: could not parse language CSV at ${csvPath}`,
    };
  }
}

/**
 * FR52 – Classification-tree hard gate.
 *
 * The language CSV is authoritative while the live afrik_languages table is
 * empty. Every language row must point to an existing family and carry a
 * unique, valid ISO 639-3 code. People language codes follow the FR29 pattern.
 */
export function checkTreeIntegrity(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const { rows, error } = loadLanguageCsv(datasetRoot);
  const familyIds = loadFlgIds(datasetRoot);
  const seenLanguageCodes = new Map<string, string>();

  if (error) {
    errors.push(error);
  }

  for (const row of rows) {
    const rowId = row.id_langue ?? "(unknown)";
    const isoCode = row.code_iso_639_3 ?? "";
    const familyId = row.id_famille ?? "";

    if (!ISO_639_3_PATTERN.test(isoCode)) {
      errors.push(
        `FR52 language row "${rowId}": invalid ISO 639-3 code "${isoCode}" (expected 3 lowercase letters)`
      );
    } else {
      const firstRowId = seenLanguageCodes.get(isoCode);
      if (firstRowId) {
        errors.push(
          `FR52 language rows "${firstRowId}" and "${rowId}": duplicate ISO 639-3 code "${isoCode}"`
        );
      } else {
        seenLanguageCodes.set(isoCode, rowId);
      }
    }

    if (!familyIds.has(familyId)) {
      errors.push(
        `FR52 language "${isoCode}": family "${familyId}" has no matching FLG JSON file`
      );
    }
  }

  for (const { file, fullPath } of collectPplFiles(datasetRoot)) {
    let data: { content?: { languages?: { isoCodes?: unknown[] } } };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`FR52 ${file}: could not parse JSON`);
      continue;
    }

    const isoCodes = data?.content?.languages?.isoCodes ?? [];
    for (const code of isoCodes) {
      if (typeof code !== "string" || !ISO_639_3_PATTERN.test(code)) {
        errors.push(
          `FR52 ${file}: invalid ISO 639-3 language code "${code}" (expected 3 lowercase letters)`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR52-coverage – Per-family people-to-language coverage.
 *
 * This is informational until the language tier is complete, so it always
 * returns ok:true and warns only for families with unlinked peoples.
 */
export function checkTreeCoverage(datasetRoot: string): ValidationResult {
  const { rows } = loadLanguageCsv(datasetRoot);
  const languageCodesByFamily = new Map<string, Set<string>>();
  const coverageByFamily = new Map<
    string,
    { linked: number; unlinked: number }
  >();

  for (const row of rows) {
    const familyId = row.id_famille ?? "";
    const isoCode = row.code_iso_639_3 ?? "";
    if (!familyId || !ISO_639_3_PATTERN.test(isoCode)) continue;

    const codes = languageCodesByFamily.get(familyId) ?? new Set<string>();
    codes.add(isoCode);
    languageCodesByFamily.set(familyId, codes);
  }

  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    let data: {
      languageFamilyId?: unknown;
      content?: { languages?: { isoCodes?: unknown[] } };
    };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }

    if (typeof data.languageFamilyId !== "string") continue;

    const familyId = data.languageFamilyId;
    const familyCodes =
      languageCodesByFamily.get(familyId) ?? new Set<string>();
    const peopleCodes = data?.content?.languages?.isoCodes ?? [];
    const linked = peopleCodes.some(
      (code) => typeof code === "string" && familyCodes.has(code)
    );
    const counts = coverageByFamily.get(familyId) ?? {
      linked: 0,
      unlinked: 0,
    };

    if (linked) {
      counts.linked++;
    } else {
      counts.unlinked++;
    }
    coverageByFamily.set(familyId, counts);
  }

  const warnings = [...coverageByFamily.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .filter(([, counts]) => counts.unlinked > 0)
    .map(([familyId, counts]) => {
      const total = counts.linked + counts.unlinked;
      return `FR52-coverage ${familyId}: ${counts.linked} linked / ${counts.unlinked} unlinked / ${total} total`;
    });

  return { ok: true, errors: [], warnings };
}

/**
 * Source tiers – resolves every cited URL through the authorised source
 * catalogue and reports which citations will publish as `unverified`. No
 * citation is refused: the tier is the signal.
 */
export function checkAuthorizedSourceTiers(
  datasetRoot: string
): ValidationResult {
  const warnings: string[] = [];

  for (const fullPath of collectJsonFiles(datasetRoot)) {
    let data: unknown;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }

    checkSourcesInValue(
      path.relative(datasetRoot, fullPath),
      data,
      "",
      warnings
    );
  }

  return { ok: true, errors: [], warnings };
}

/**
 * The four standings a `sources[]` entry may declare. Three are tiers carrying
 * authority; `needs_review` is the explicit "nobody has adjudicated this yet"
 * marker, stored as NULL rather than folded onto `unverified` — folding it
 * would state a judgement nobody made. Anything else is a straggler from a
 * retired scale.
 */
export const SOURCE_STANDINGS: ReadonlySet<string> = new Set([
  "official",
  "referenced",
  "unverified",
  "needs_review",
]);

/**
 * A source title is the global identity of a source row: `sources_title_key`
 * is UNIQUE and every loader upserts `onConflict: "title"`. So one title must
 * carry one locator, or the corpus silently disagrees with itself.
 *
 * This models what the loaders already enforce, and the validator did not. The
 * patronyme loader rejects a conflicting title outright — that is how five
 * fiches froze all 777 dossiers while this script reported 0 errors. The other
 * loaders resolve the conflict by last-write-wins, which is worse: 54 country
 * fiches citing one "UNFPA – World Population Dashboard" collapsed onto a
 * single row whose URL was whichever country loaded last, so a reader
 * following the citation landed on another country's page.
 */
const UNVERIFIED_ONLY_SOURCE_KINDS: ReadonlySet<string> = new Set([
  "oral_tradition",
  "ethniafrica_synthesis",
]);

export function checkSourceIdentity(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const locatorsByTitle = new Map<string, Map<string, string[]>>();

  const visit = (node: unknown, fiche: string): void => {
    if (Array.isArray(node)) {
      node.forEach((item) => visit(item, fiche));
      return;
    }
    if (typeof node !== "object" || node === null) return;

    for (const [key, value] of Object.entries(node)) {
      if (key === "sources" && Array.isArray(value)) {
        for (const entry of value) {
          if (typeof entry !== "object" || entry === null) continue;
          const {
            title,
            tier,
            url,
            source_kind: kind,
          } = entry as Record<string, unknown>;
          if (typeof title !== "string" || title.length === 0) continue;

          if (tier !== undefined && !SOURCE_STANDINGS.has(String(tier))) {
            errors.push(
              `${fiche}: source "${title}" declares standing "${String(tier)}", ` +
                `which is not one of ${[...SOURCE_STANDINGS].join(", ")}`
            );
          }

          // Mirrors sources_source_kind_check: a kind the vocabulary does not
          // know passes every fiche gate and is refused only by the sync.
          if (
            kind !== undefined &&
            !(SOURCE_KINDS as readonly unknown[]).includes(kind)
          ) {
            errors.push(
              `${fiche}: source "${title}" declares kind "${String(kind)}", ` +
                `which is not one of ${SOURCE_KINDS.join(", ")}`
            );
          }

          // Mirrors sources_new_kind_tier_check (migration 089). Unchecked
          // here, a "referenced" oral_tradition source passed every PR gate
          // and was then refused by both database syncs (PAT_CAMARA,
          // PAT_KONATE, 2026-10-06). A published edition of an oral account
          // is "academic"; the oral kinds are for accounts held as such.
          if (
            UNVERIFIED_ONLY_SOURCE_KINDS.has(String(kind)) &&
            tier !== "unverified"
          ) {
            errors.push(
              `${fiche}: source "${title}" of kind "${String(kind)}" must be unverified, ` +
                `not "${String(tier)}" — the database refuses any other standing ` +
                `(sources_new_kind_tier_check); a published edition is kind "academic"`
            );
          }

          const locator = JSON.stringify([
            tier ?? null,
            url ?? null,
            kind ?? null,
          ]);
          const seen =
            locatorsByTitle.get(title) ?? new Map<string, string[]>();
          seen.set(locator, [...(seen.get(locator) ?? []), fiche]);
          locatorsByTitle.set(title, seen);
        }
      }
      visit(value, fiche);
    }
  };

  for (const fullPath of collectJsonFiles(datasetRoot)) {
    let data: unknown;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }
    visit(data, path.relative(datasetRoot, fullPath));
  }

  for (const [title, locators] of [...locatorsByTitle].sort(([a], [b]) =>
    a.localeCompare(b)
  )) {
    if (locators.size < 2) continue;
    const where = [...locators.values()].flat().sort().slice(0, 4).join(", ");
    errors.push(
      `source "${title}" is cited with ${locators.size} different ` +
        `tier/URL/provenance combinations (${where}) — one title, one locator`
    );
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

/**
 * Source entries whose locator is still a live World Factbook address,
 * measured 2026-09-14.
 *
 * The CIA sunset The World Factbook on 2026-02-04 and its country URLs now
 * redirect to the farewell page, so each of these citations points a reader at
 * nothing. The edition stays an official, dated publication; only the locator
 * died.
 *
 * A ratchet with two edges: above it, a new live
 * Factbook URL was cited; below it, repairs landed and the constant must follow
 * in the same change. A repair swaps the locator for a Wayback Machine
 * snapshot taken before 2026-02-04, or re-sources the claim. At 0, delete the
 * ratchet and make any live Factbook URL a plain error.
 */
// 132 -> 130 on 2026-10-10: the fourteen duplicate people fiches folded that
// day took their own Factbook citations with them.
// 130 -> 125 on 2026-10-11: the twenty-four folds of waves 4 and 5 took the
// retired fiches' Factbook citations with them.
// 125 -> 123 on 2026-10-11: the Papelo and Songhay macro-group fiches, folded
// in waves 6 and 7, took their Factbook citations with them.
// 123 -> 122 on 2026-10-11: the second Sango fiche, folded after wave 8, took
// its Factbook citation with it.
// 122 -> 121 on 2026-10-12: the Surma fiche, folded into PPL_SURI after
// wave 10, took its Factbook citation with it.
// 121 -> 119 the same day: the Yerima and Kirdi fiches, retired after wave 12,
// took their Factbook citations with them.
// 119 -> 115 on 2026-10-14: the people fiches of waves 14 to 19 folded or
// withdrawn that day took four Factbook citations with them.
// 115 -> 112 on 2026-10-18: the Guwa, Mbogo and Mobe fiches, withdrawn after
// wave 24 as unattested, took their Factbook citations with them.
export const RETIRED_CIA_FACTBOOK_URL_CEILING = 110;

const LIVE_CIA_FACTBOOK =
  /cia\.gov\/(?:library\/publications\/)?the-world-factbook/i;
// An archived snapshot embeds the dead address in its own path; strip it first
// so a repaired locator is not counted as live.
const WAYBACK_SNAPSHOT = /web\.archive\.org\/web\/[^/\s]+\/\S*/gi;

// `notes` is deliberately not read: a repaired entry may name the original
// address there when it records the snapshot chain. `title` is, because one
// fiche holds its only locator in the title with `url: null`.
const FACTBOOK_LOCATOR_FIELDS = ["url", "reference", "title"] as const;

function holdsLiveFactbookAddress(value: unknown): value is string {
  return (
    typeof value === "string" &&
    LIVE_CIA_FACTBOOK.test(value.replace(WAYBACK_SNAPSHOT, ""))
  );
}

export function checkRetiredCiaFactbookUrls(
  datasetRoot: string,
  ceiling: number = RETIRED_CIA_FACTBOOK_URL_CEILING
): ValidationResult {
  const citations: string[] = [];

  const visit = (node: unknown, fiche: string, nodePath: string): void => {
    if (Array.isArray(node)) {
      node.forEach((item, i) => visit(item, fiche, `${nodePath}[${i}]`));
      return;
    }
    if (typeof node !== "object" || node === null) return;

    for (const [key, value] of Object.entries(node)) {
      const childPath = nodePath ? `${nodePath}.${key}` : key;
      if (key === "sources" && Array.isArray(value)) {
        value.forEach((entry, i) => {
          const record: Record<string, unknown> =
            typeof entry === "object" && entry !== null
              ? (entry as Record<string, unknown>)
              : { url: entry };
          const locator = FACTBOOK_LOCATOR_FIELDS.map((f) => record[f]).find(
            holdsLiveFactbookAddress
          );
          if (!locator) return;
          const title =
            typeof record.title === "string" ? record.title : "(untitled)";
          citations.push(
            `${fiche}: ${childPath}[${i}] "${title}" cites ${locator}`
          );
        });
      }
      visit(value, fiche, childPath);
    }
  };

  for (const fullPath of collectJsonFiles(datasetRoot)) {
    let data: unknown;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }
    visit(data, path.relative(datasetRoot, fullPath), "");
  }

  const count = citations.length;
  if (count === ceiling) return { ok: true, errors: [], warnings: [] };

  if (count > ceiling) {
    return {
      ok: false,
      errors: [
        `Live World Factbook locators rose to ${count} (ceiling ${ceiling}) — ` +
          `the Factbook was sunset on 2026-02-04; cite a dated Wayback Machine ` +
          `snapshot taken before that day, or re-source the claim`,
        ...citations.sort(),
      ],
      warnings: [],
    };
  }

  return {
    ok: false,
    errors: [
      `Live World Factbook locators fell to ${count} (ceiling ${ceiling}) — ` +
        `lower RETIRED_CIA_FACTBOOK_URL_CEILING to ${count} in the same change`,
    ],
    warnings: [],
  };
}

/**
 * FR30 + FR31 – Source URL resolvability (nightly only).
 * Skipped unless process.env.CHECK_SOURCE_URLS === "true".
 * Writes results to dataset/source-url-health.log (two levels above datasetRoot,
 * i.e. path.join(datasetRoot, "../..", "source-url-health.log")).
 */
export async function checkSourceUrls(
  datasetRoot: string
): Promise<ValidationResult> {
  if (process.env.CHECK_SOURCE_URLS !== "true") {
    return { ok: true, errors: [], warnings: [] };
  }

  const errors: string[] = [];
  const warnings: string[] = [];
  const urlRegex = /https?:\/\/[^\s"')]+/g;

  // Collect unique URLs from all PPL sources.
  // FR30 targets "verified fiches" — the current PPL JSON schema has no `verified` field,
  // so all fiches are swept. Add a filter here if a `verified` field is introduced.
  const uniqueUrls = new Set<string>();
  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    let data: { content?: { sources?: unknown[] } };
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }
    const sources = data?.content?.sources ?? [];
    for (const source of sources) {
      if (typeof source !== "string") continue;
      const matches = source.match(urlRegex);
      if (matches) {
        for (const url of matches) uniqueUrls.add(url);
      }
    }
  }

  // Also sweep relation source URLs (REL-5/REL-7, Story 11.3).
  for (const { fullPath } of collectRelationFiles(datasetRoot)) {
    let data: RawRelationFile;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      continue;
    }
    for (const source of data.sources ?? []) {
      if (typeof source?.url !== "string") continue;
      const matches = source.url.match(urlRegex);
      if (matches) {
        for (const url of matches) uniqueUrls.add(url);
      }
    }
  }

  // HEAD-check each URL with a fresh AbortController per request
  const logLines: string[] = [];

  for (const url of uniqueUrls) {
    const controller = new AbortController();
    const ts = new Date().toISOString();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        method: "HEAD",
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        logLines.push(`[${ts}] OK ${url}`);
      } else {
        logLines.push(`[${ts}] FAIL ${url} (HTTP ${res.status})`);
        errors.push(`URL unreachable (HTTP ${res.status}): ${url}`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      logLines.push(`[${ts}] FAIL ${url} (${(err as Error).message})`);
      errors.push(`URL unreachable: ${url}`);
    }
  }

  // Write log file: dataset/source-url-health.log
  // datasetRoot = <repo>/dataset/source/afrik  →  go up two levels to reach dataset/
  const logPath = path.join(datasetRoot, "../..", "source-url-health.log");
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(
    logPath,
    logLines.join("\n") + (logLines.length ? "\n" : "")
  );

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR32 – population/percentageInCountry consistency.
 *
 * For each entry under `content.demographics.peoples` in `pays/*.json`,
 * if BOTH `population` and `percentageInCountry` are present, the implied
 * percentage `(population / country_total) × 100` must agree with the stated
 * `percentageInCountry` within 2 percentage points.
 *
 * This is a **hard gate** — a drift fails the build. The docblock claimed
 * `soft: true` long after that stopped being true, on the grounds that
 * dropping a drifting `population` would collapse the value to 0 on the
 * country page. That precondition is gone: the transformer now leaves an
 * undeclared headcount undefined and the fiche prints "Donnée manquante".
 *
 * Country totals are loaded from `public/pays_demographie.csv`, keyed by
 * country **and** year. A headcount is read against the total of its own
 * `referenceYear`, defaulting to the atlas's 2025 — a census count is dated by
 * its census, and measuring Kenya's 2019 figures against a 2025 total invents
 * a drift that says nothing about the value. A country with no row for the
 * atlas year, or a headcount dated to a year the CSV does not cover, is
 * skipped with a warning rather than measured against a total that is not
 * its own (no invented data). Issue #129 owns ZAF.
 *
 * Per issue #130 KISS option 2, the `population` field is the optional one:
 * when both are present and drift > 2 pp, delete `population`.
 */
const FR32_DRIFT_PP = 2;
const FR32_ZAF_SOFT = new Set(["ZAF"]); // owned by issue #129

/**
 * The year a headcount is read against when the fiche does not date it. It is
 * the atlas's own reference year, so an undated value keeps the meaning it had
 * before `referenceYear` existed.
 */
const ATLAS_REFERENCE_YEAR = 2025;

export function checkPopulationPercentageDrift(
  datasetRoot: string,
  paysCsvPath: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) {
    return { ok: true, errors, warnings };
  }

  // Country totals, keyed by country *and* year: a census headcount is dated
  // by its census, and measuring it against another year's total manufactures
  // a drift that says nothing about the value.
  const totals = new Map<string, number>();
  if (fs.existsSync(paysCsvPath)) {
    const rows = loadCSV(paysCsvPath);
    for (const row of rows) {
      const id = row.id_pays;
      const year = Number(row.annee);
      const pop = Number(row.population_totale);
      if (id && Number.isFinite(year) && Number.isFinite(pop) && pop > 0) {
        totals.set(`${id}:${year}`, pop);
      }
    }
  } else {
    warnings.push(
      `FR32: country totals CSV not found at ${paysCsvPath} — check skipped`
    );
    return { ok: true, errors, warnings };
  }

  const files = fs.readdirSync(paysDir).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const id = path.basename(file, ".json");
    if (!totals.has(`${id}:${ATLAS_REFERENCE_YEAR}`)) {
      warnings.push(
        `FR32 ${id}: no row in pays_demographie.csv — drift check skipped (no invented total)`
      );
      continue;
    }

    let data: {
      content?: {
        demographics?: {
          peoples?: Array<{
            name?: string;
            population?: number;
            percentageInCountry?: number;
            referenceYear?: number;
          }>;
        };
      };
    };
    try {
      data = JSON.parse(fs.readFileSync(path.join(paysDir, file), "utf-8"));
    } catch {
      warnings.push(`FR32 ${file}: could not parse JSON`);
      continue;
    }

    const peoples = data?.content?.demographics?.peoples ?? [];
    for (const entry of peoples) {
      if (typeof entry?.population !== "number") continue;
      if (typeof entry?.percentageInCountry !== "number") continue;

      const year = entry.referenceYear ?? ATLAS_REFERENCE_YEAR;
      const total = totals.get(`${id}:${year}`);
      if (!total) {
        warnings.push(
          `FR32 ${id}/${entry.name ?? "(unnamed)"}: headcount dated ${year}, but pays_demographie.csv holds no total for that year — drift check skipped (no invented total)`
        );
        continue;
      }

      const implied = (entry.population / total) * 100;
      const drift = Math.abs(implied - entry.percentageInCountry);
      if (drift > FR32_DRIFT_PP) {
        const msg = `FR32 ${id}/${entry.name ?? "(unnamed)"}: population ${entry.population} implies ${implied.toFixed(2)}% of the ${year} total but percentageInCountry is ${entry.percentageInCountry}% (drift ${drift.toFixed(2)} pp > ${FR32_DRIFT_PP} pp threshold) — date the headcount with referenceYear, or drop it`;
        if (FR32_ZAF_SOFT.has(id)) {
          warnings.push(msg + " [soft: owned by issue #129]");
        } else {
          errors.push(msg);
        }
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR33 — `nameFr` must hold the country's name of ordinary use, not a
 * duplicate of `nameOfficial` (the protocol name).
 *
 * Hard gate: `nameFr` must be a non-empty string, and when `nameOfficial`
 * is also present, the two must differ.
 */
export function checkCountryNameFrDistinctFromOfficial(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const paysDir = path.join(datasetRoot, "pays");
  if (!fs.existsSync(paysDir)) {
    return { ok: true, errors, warnings };
  }

  const files = fs.readdirSync(paysDir).filter((f) => f.endsWith(".json"));
  for (const file of files) {
    const id = path.basename(file, ".json");

    let data: { id?: string; nameFr?: string; nameOfficial?: string };
    try {
      data = JSON.parse(fs.readFileSync(path.join(paysDir, file), "utf-8"));
    } catch {
      warnings.push(`FR33 ${file}: could not parse JSON`);
      continue;
    }

    const countryId = data.id ?? id;

    if (typeof data.nameFr !== "string" || data.nameFr.trim() === "") {
      errors.push(`FR33 ${countryId}: nameFr is missing or empty`);
      continue;
    }

    if (
      typeof data.nameOfficial === "string" &&
      data.nameOfficial.trim() !== "" &&
      data.nameFr === data.nameOfficial
    ) {
      errors.push(
        `FR33 ${countryId}: nameFr duplicates nameOfficial ("${data.nameFr}") — nameFr must hold the name of ordinary use, not the protocol name`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * FR80 – Migration event integrity (Story 12.1).
 *
 * Validates every dataset/source/afrik/migrations/*.json fiche against the
 * strict model public/modele-migration.json: id format/uniqueness,
 * classificationStatus, the open eventType enum (read from the model file —
 * never duplicated here), time-range coherence, source tiers, resolvable
 * PPL references, valid GeoJSON geometry, and exact key match with the model.
 */

const MIGRATION_CLASSIFICATION_STATUSES = new Set([
  "consensual",
  "contested",
  "colonial-legacy",
  "reconstructive",
]);

const MGR_ID_REGEX = /^MGR_[A-Z0-9_]+$/;

const MIGRATION_GEOMETRY_BBOX = {
  minLon: -30,
  maxLon: 80,
  minLat: -40,
  maxLat: 40,
};

interface MigrationSource {
  title?: unknown;
  url?: unknown;
  year?: unknown;
  tier?: unknown;
  notes?: unknown;
}

interface MigrationFiche {
  id?: unknown;
  classificationStatus?: unknown;
  eventType?: unknown;
  timeRange?: {
    startYear?: unknown;
    endYear?: unknown;
    datingNote?: unknown;
  };
  geometry?: { type?: unknown; coordinates?: unknown };
  peoplesInvolved?: Array<{ id?: unknown; role?: unknown }>;
  content?: {
    debate?: unknown;
    sources?: MigrationSource[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

/** Return the set of PPL ids declared across dataset/source/afrik/peuples/**. */
function loadPplIds(datasetRoot: string): Set<string> {
  const ids = new Set<string>();
  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    try {
      const data = JSON.parse(fs.readFileSync(fullPath, "utf-8")) as {
        id?: string;
      };
      if (data.id) ids.add(data.id);
    } catch {
      // Parse failures are surfaced by FR27/other checks; stay silent here.
    }
  }
  return ids;
}

function isMigrationPosition(pos: unknown): pos is [number, number] {
  return (
    Array.isArray(pos) &&
    pos.length >= 2 &&
    typeof pos[0] === "number" &&
    typeof pos[1] === "number"
  );
}

function isValidMigrationGeometry(geometry: unknown): geometry is {
  type: string;
  coordinates: unknown;
} {
  if (!geometry || typeof geometry !== "object") return false;
  const { type, coordinates } = geometry as {
    type?: unknown;
    coordinates?: unknown;
  };

  if (type === "LineString") {
    return (
      Array.isArray(coordinates) &&
      coordinates.length >= 2 &&
      coordinates.every(isMigrationPosition)
    );
  }
  if (type === "MultiLineString") {
    return (
      Array.isArray(coordinates) &&
      coordinates.length >= 1 &&
      coordinates.every(
        (line) =>
          Array.isArray(line) &&
          line.length >= 2 &&
          line.every(isMigrationPosition)
      )
    );
  }
  if (type === "Polygon") {
    return (
      Array.isArray(coordinates) &&
      coordinates.length >= 1 &&
      coordinates.every(
        (ring) =>
          Array.isArray(ring) &&
          ring.length >= 4 &&
          ring.every(isMigrationPosition)
      )
    );
  }
  return false;
}

/** Flatten a validated migration geometry's coordinates into a flat position list. */
function collectMigrationPositions(geometry: {
  type: string;
  coordinates: unknown;
}): Array<[number, number]> {
  const { type, coordinates } = geometry;
  if (type === "LineString") return coordinates as Array<[number, number]>;
  if (type === "MultiLineString") {
    return (coordinates as Array<Array<[number, number]>>).flat();
  }
  if (type === "Polygon") {
    return (coordinates as Array<Array<[number, number]>>).flat();
  }
  return [];
}

export function validateMigrationEvents(
  datasetRoot: string,
  modelPath: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const migrationsDir = path.join(datasetRoot, "migrations");
  if (!fs.existsSync(migrationsDir)) {
    return { ok: true, errors: [], warnings: [] };
  }

  if (!fs.existsSync(modelPath)) {
    return {
      ok: false,
      errors: [`Migration model not found at ${modelPath}`],
      warnings: [],
    };
  }

  let model: {
    _meta?: { eventTypeEnum?: unknown };
    content?: Record<string, unknown>;
    [key: string]: unknown;
  };
  try {
    model = JSON.parse(fs.readFileSync(modelPath, "utf-8"));
  } catch {
    return {
      ok: false,
      errors: [`Could not parse migration model at ${modelPath}`],
      warnings: [],
    };
  }

  const eventTypeEnum = new Set(
    Array.isArray(model._meta?.eventTypeEnum) ? model._meta.eventTypeEnum : []
  );
  const modelTopKeys = new Set(Object.keys(model).filter((k) => k !== "_meta"));
  const modelContentKeys = new Set(Object.keys(model.content ?? {}));

  const pplIds = loadPplIds(datasetRoot);
  const currentYear = new Date().getFullYear();
  const seenIds = new Map<string, string>();

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".json"));

  for (const file of files) {
    const fullPath = path.join(migrationsDir, file);
    let data: MigrationFiche;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`${file}: could not parse JSON`);
      continue;
    }

    // Key match — no skipped, renamed, or invented sections.
    const ficheTopKeys = new Set(
      Object.keys(data).filter((k) => k !== "_meta")
    );
    const missingTop = [...modelTopKeys].filter((k) => !ficheTopKeys.has(k));
    const extraTop = [...ficheTopKeys].filter((k) => !modelTopKeys.has(k));
    if (missingTop.length || extraTop.length) {
      errors.push(
        `${file}: top-level keys do not match modele-migration.json (missing: ${
          missingTop.join(", ") || "none"
        }; unexpected: ${extraTop.join(", ") || "none"})`
      );
    }
    if (data.content && typeof data.content === "object") {
      const ficheContentKeys = new Set(Object.keys(data.content));
      const missingContent = [...modelContentKeys].filter(
        (k) => !ficheContentKeys.has(k)
      );
      const extraContent = [...ficheContentKeys].filter(
        (k) => !modelContentKeys.has(k)
      );
      if (missingContent.length || extraContent.length) {
        errors.push(
          `${file}: content keys do not match modele-migration.json (missing: ${
            missingContent.join(", ") || "none"
          }; unexpected: ${extraContent.join(", ") || "none"})`
        );
      }
    }

    // id format + uniqueness.
    const id = typeof data.id === "string" ? data.id : undefined;
    if (!id || !MGR_ID_REGEX.test(id)) {
      errors.push(`${file}: id "${data.id}" does not match ^MGR_[A-Z0-9_]+$`);
    } else if (seenIds.has(id)) {
      errors.push(
        `${file}: duplicate migration id "${id}" (first seen in ${seenIds.get(id)})`
      );
    } else {
      seenIds.set(id, file);
    }

    // classificationStatus.
    const classificationStatus =
      typeof data.classificationStatus === "string"
        ? data.classificationStatus
        : undefined;
    if (
      !classificationStatus ||
      !MIGRATION_CLASSIFICATION_STATUSES.has(classificationStatus)
    ) {
      errors.push(
        `${file}: classificationStatus "${data.classificationStatus}" is missing or invalid`
      );
    }

    // eventType — open enum, values read from the model file only.
    const eventType =
      typeof data.eventType === "string" ? data.eventType : undefined;
    if (!eventType || !eventTypeEnum.has(eventType)) {
      errors.push(
        `${file}: eventType "${data.eventType}" is missing or not in the allowed set from modele-migration.json`
      );
    }

    // timeRange coherence.
    const startYear = data.timeRange?.startYear;
    const endYear = data.timeRange?.endYear;
    if (!Number.isInteger(startYear) || !Number.isInteger(endYear)) {
      errors.push(
        `${file}: timeRange.startYear and timeRange.endYear must be integers`
      );
    } else {
      const start = startYear as number;
      const end = endYear as number;
      if (start > end) {
        errors.push(
          `${file}: timeRange.startYear (${start}) is after timeRange.endYear (${end})`
        );
      }
      if (
        start < -10000 ||
        start > currentYear ||
        end < -10000 ||
        end > currentYear
      ) {
        errors.push(
          `${file}: timeRange years must be within [-10000, ${currentYear}]`
        );
      }
    }

    const sources = Array.isArray(data.content?.sources)
      ? (data.content!.sources as MigrationSource[])
      : [];
    const isContested = classificationStatus === "contested";
    const isColonialLegacy = classificationStatus === "colonial-legacy";

    if ((isContested || isColonialLegacy) && sources.length < 2) {
      errors.push(
        `${file}: classificationStatus "${classificationStatus}" requires at least 2 sources`
      );
    }

    // DEC-055 (REQ-169): what a contested event or a non-official source
    // leaves unsaid is reported for the curator, never a reason to withhold
    // the event. Fewer than two sources on a contested event still fails above.
    if (isContested) {
      const datingNote = data.timeRange?.datingNote;
      if (typeof datingNote !== "string" || !datingNote.trim()) {
        warnings.push(
          `${file}: contested event has no timeRange.datingNote — the dates are shown without why they are debated`
        );
      }
      const debate = data.content?.debate;
      if (typeof debate !== "string" || !debate.trim()) {
        warnings.push(
          `${file}: contested event has no content.debate — the positions in the debate are not shown`
        );
      }
    }

    sources.forEach((source, i) => {
      if (!SOURCE_STANDINGS.has(String(source.tier))) {
        errors.push(
          `${file}: content.sources[${i}] must record a tier — one of ${[
            ...SOURCE_STANDINGS,
          ].join(", ")}`
        );
      } else if (
        source.tier !== "official" &&
        (typeof source.notes !== "string" || !source.notes.trim())
      ) {
        warnings.push(
          `${file}: content.sources[${i}] at standing "${source.tier}" carries no notes`
        );
      }
    });

    // peoplesInvolved — every id must resolve to an existing PPL fiche.
    const peoplesInvolved = Array.isArray(data.peoplesInvolved)
      ? data.peoplesInvolved
      : [];
    peoplesInvolved.forEach((p, i) => {
      const pplId = typeof p?.id === "string" ? p.id : undefined;
      if (!pplId || !pplIds.has(pplId)) {
        errors.push(
          `${file}: peoplesInvolved[${i}].id "${p?.id}" does not resolve to an existing PPL fiche`
        );
      }
    });

    // geometry — valid GeoJSON; out-of-bbox coordinates are a warning, not an error.
    if (!isValidMigrationGeometry(data.geometry)) {
      errors.push(
        `${file}: geometry is not a valid GeoJSON LineString/MultiLineString/Polygon`
      );
    } else {
      const positions = collectMigrationPositions(data.geometry);
      const outOfBbox = positions.some(
        ([lon, lat]) =>
          lon < MIGRATION_GEOMETRY_BBOX.minLon ||
          lon > MIGRATION_GEOMETRY_BBOX.maxLon ||
          lat < MIGRATION_GEOMETRY_BBOX.minLat ||
          lat > MIGRATION_GEOMETRY_BBOX.maxLat
      );
      if (outOfBbox) {
        warnings.push(
          `${file}: geometry has coordinates outside the Africa + maritime-margin bbox (lon [-30,80], lat [-40,40])`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * CR3-CR5 – Colonial-event validator rules (Epic 13, Story 13.4).
 * Scoped to the four colonization eventTypes (fragmentation, displacement,
 * imposed_name, resistance) among dataset/source/afrik/migrations/*.json.
 */

const COLONIAL_EVENT_TYPES = new Set([
  "fragmentation",
  "displacement",
  "imposed_name",
  "resistance",
]);

/** Every dataset/source/afrik/migrations/*.json fiche, parsed (silently skips unparsable files). */
function collectMigrationFiches(
  datasetRoot: string
): Array<{ file: string; data: MigrationFiche }> {
  const migrationsDir = path.join(datasetRoot, "migrations");
  if (!fs.existsSync(migrationsDir)) return [];

  const results: Array<{ file: string; data: MigrationFiche }> = [];
  for (const file of fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".json"))) {
    try {
      const data = JSON.parse(
        fs.readFileSync(path.join(migrationsDir, file), "utf-8")
      );
      results.push({ file, data });
    } catch {
      // Parse failures are surfaced by FR80; stay silent here.
    }
  }
  return results;
}

/**
 * PPL ids whose fiche's nameHistory tells a name imposed from outside: an
 * `imposition` account naming who imposed it, which is what a noms/ record's
 * non-empty imposedBy became when the records were folded in (REQ-196).
 */
function loadImposedNamePplIds(datasetRoot: string): Set<string> {
  const ids = new Set<string>();
  for (const { fullPath } of collectPplFiles(datasetRoot)) {
    try {
      const data = JSON.parse(fs.readFileSync(fullPath, "utf-8")) as {
        id?: unknown;
        nameHistory?: {
          names?: Array<{
            accounts?: Array<{ aspect?: unknown; actors?: unknown[] }>;
          }>;
        };
      };
      const hasImposedName = (data.nameHistory?.names ?? []).some((name) =>
        (name?.accounts ?? []).some(
          (account) =>
            account?.aspect === "imposition" &&
            Array.isArray(account.actors) &&
            account.actors.length > 0
        )
      );
      if (hasImposedName && typeof data.id === "string") {
        ids.add(data.id);
      }
    } catch {
      // Parse failures are surfaced by the fiche checks; stay silent here.
    }
  }
  return ids;
}

/**
 * CR3 – Every imposed_name event must reference, via peoplesInvolved, a PPL
 * id whose fiche's nameHistory tells the imposed name (an `imposition`
 * account naming who imposed it). Events with no such name are rejected.
 */
export function checkColonialEventCr3(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const fiches = collectMigrationFiches(datasetRoot);
  if (fiches.length === 0) return { ok: true, errors, warnings };

  const imposedNamePplIds = loadImposedNamePplIds(datasetRoot);

  for (const { file, data } of fiches) {
    if (data.eventType !== "imposed_name") continue;

    const peoplesInvolved = Array.isArray(data.peoplesInvolved)
      ? data.peoplesInvolved
      : [];
    const referencesRecord = peoplesInvolved.some(
      (p) => typeof p?.id === "string" && imposedNamePplIds.has(p.id)
    );

    if (!referencesRecord) {
      const ids = peoplesInvolved.map((p) => p?.id ?? "?").join(", ");
      errors.push(
        `CR3: ${file}: imposed_name event does not reference an imposed name — none of peoplesInvolved [${ids}] has a fiche whose nameHistory tells a name imposed from outside`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * CR4 – Every colonial event cites at least one source, each with a tier, and
 * at least two when classificationStatus is "contested" or "colonial-legacy".
 * An event resting only on `unverified` sources, or citing Wikipedia directly,
 * is reported and published labelled (DEC-055, REQ-169).
 */
export function checkColonialEventCr4(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const fiches = collectMigrationFiches(datasetRoot);
  if (fiches.length === 0) return { ok: true, errors, warnings };

  for (const { file, data } of fiches) {
    const eventType = typeof data.eventType === "string" ? data.eventType : "";
    if (!COLONIAL_EVENT_TYPES.has(eventType)) continue;

    const sources = Array.isArray(data.content?.sources)
      ? (data.content!.sources as MigrationSource[])
      : [];
    const classificationStatus =
      typeof data.classificationStatus === "string"
        ? data.classificationStatus
        : undefined;

    if (sources.length === 0) {
      errors.push(
        `CR4: ${file}: cites no source — a colonial event needs at least one, at any standing`
      );
    }

    sources.forEach((source, i) => {
      const url = typeof source.url === "string" ? source.url : "";
      if (/wikipedia\.org/i.test(url)) {
        warnings.push(
          `CR4: ${file}: content.sources[${i}] cites Wikipedia directly — cite the primary source it points to, at its own standing: "${url}"`
        );
      }
      if (!SOURCE_STANDINGS.has(String(source.tier))) {
        errors.push(
          `CR4: ${file}: content.sources[${i}] must record a tier — one of ${[
            ...SOURCE_STANDINGS,
          ].join(", ")}`
        );
      }
    });

    const standing = unauthoritativeStanding(sources);
    if (standing) warnings.push(`CR4: ${file}: ${standing}`);

    const requiresTwoSources =
      classificationStatus === "contested" ||
      classificationStatus === "colonial-legacy";
    if (requiresTwoSources && sources.length < 2) {
      errors.push(
        `CR4: ${file}: classificationStatus "${classificationStatus}" requires at least 2 sources (found ${sources.length})`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * CR5 – Every colonial event carries a date/date-range (timeRange years or a
 * non-empty datingNote), a valid geometry, ≥1 peoplesInvolved entry resolving
 * to an existing PPL fiche, and a valid classificationStatus. Does not fail
 * merely because a given colonial eventType has zero fiches (FR87 empty state).
 */
export function checkColonialEventCr5(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const fiches = collectMigrationFiches(datasetRoot);
  if (fiches.length === 0) return { ok: true, errors, warnings };

  const pplIds = loadPplIds(datasetRoot);

  for (const { file, data } of fiches) {
    const eventType = typeof data.eventType === "string" ? data.eventType : "";
    if (!COLONIAL_EVENT_TYPES.has(eventType)) continue;

    const startYear = data.timeRange?.startYear;
    const endYear = data.timeRange?.endYear;
    const datingNote = data.timeRange?.datingNote;
    const hasYears = Number.isInteger(startYear) && Number.isInteger(endYear);
    const hasDatingNote =
      typeof datingNote === "string" && datingNote.trim() !== "";
    if (!hasYears && !hasDatingNote) {
      errors.push(
        `CR5: ${file}: missing timeRange — startYear/endYear (integers) or a non-empty datingNote is required`
      );
    }

    if (!isValidMigrationGeometry(data.geometry)) {
      errors.push(`CR5: ${file}: missing or invalid geometry/location`);
    }

    const peoplesInvolved = Array.isArray(data.peoplesInvolved)
      ? data.peoplesInvolved
      : [];
    if (peoplesInvolved.length === 0) {
      errors.push(
        `CR5: ${file}: peoplesInvolved is empty — at least one linked entity is required`
      );
    } else {
      peoplesInvolved.forEach((p, i) => {
        const pplId = typeof p?.id === "string" ? p.id : undefined;
        if (!pplId || !pplIds.has(pplId)) {
          errors.push(
            `CR5: ${file}: peoplesInvolved[${i}].id "${p?.id}" does not resolve to an existing PPL fiche`
          );
        }
      });
    }

    const classificationStatus =
      typeof data.classificationStatus === "string"
        ? data.classificationStatus
        : undefined;
    if (
      !classificationStatus ||
      !MIGRATION_CLASSIFICATION_STATUSES.has(classificationStatus)
    ) {
      errors.push(`CR5: ${file}: classificationStatus is missing or invalid`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Orphan fiches – PPL files whose parent folder doesn't exist as a FLG JSON.
 * (Complements FR26 from the PPL perspective.)
 */
export function checkOrphanFiches(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const flgIds = loadFlgIds(datasetRoot);

  for (const { flgFolder, file, fullPath } of collectPplFiles(datasetRoot)) {
    if (!flgIds.has(flgFolder)) {
      errors.push(
        `${file}: orphan PPL file – parent folder "${flgFolder}" has no matching FLG JSON (${fullPath})`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * REL-1..REL-7 – Relation validator (Epic 11, Story 11.3, FR73/FR74/FR32).
 * Validates dataset/source/afrik/relations/*.json against public/modele-relation.json.
 */

interface RawRelationSource {
  title?: unknown;
  author?: unknown;
  year?: unknown;
  url?: unknown;
  tier?: unknown;
  notes?: unknown;
}

interface RawRelationFile {
  id?: unknown;
  relationType?: unknown;
  peopleIdA?: unknown;
  peopleIdB?: unknown;
  period?: { startYear?: unknown; endYear?: unknown };
  sources?: RawRelationSource[];
}

/** List every dataset/source/afrik/relations/*.json file path. Empty when the dir is absent. */
function collectRelationFiles(
  datasetRoot: string
): Array<{ file: string; fullPath: string }> {
  const relationsDir = path.join(datasetRoot, "relations");
  if (!fs.existsSync(relationsDir)) return [];
  return fs
    .readdirSync(relationsDir)
    .filter((f) => f.endsWith(".json"))
    .map((file) => ({ file, fullPath: path.join(relationsDir, file) }));
}

/** Map a zod issue path (from relationSchema) to the REL rule id it corresponds to. */
function relationIssueRuleId(issuePath: string): string {
  if (issuePath === "id") return "REL-1";
  if (issuePath === "relationType" || issuePath === "peopleIdB") return "REL-3";
  if (issuePath.startsWith("period")) return "REL-4";
  if (issuePath === "description") return "REL-7";
  return "REL-MODEL";
}

/**
 * REL-1 (id format), REL-3 (peopleIdA≠peopleIdB, relationType enum),
 * REL-4 (period.startYear≤endYear), REL-7 (description non-empty,
 * sources[].url present + well-formed). Reuses the 11.1 parser
 * (relationSchema via parseRelationFile) rather than reimplementing it.
 */
export function checkRelationModel(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { file, fullPath } of collectRelationFiles(datasetRoot)) {
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`${file}: could not parse JSON`);
      continue;
    }

    const parsed = parseRelationFile(raw);
    if (!parsed.success) {
      for (const issue of parsed.errors ?? []) {
        errors.push(
          `${relationIssueRuleId(issue.path)}: ${file}: ${issue.path} — ${issue.message}`
        );
      }
      continue;
    }

    parsed.data!.sources.forEach((source, i) => {
      try {
        new URL(source.url);
      } catch {
        errors.push(
          `REL-7: ${file}: sources[${i}].url is not a well-formed URL: "${source.url}"`
        );
      }
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * REL-2 – peopleIdA and peopleIdB must each resolve to an existing PPL fiche.
 */
export function checkRelationReferences(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const files = collectRelationFiles(datasetRoot);
  if (files.length === 0) return { ok: true, errors, warnings };

  const pplIds = loadPplIds(datasetRoot);

  for (const { file, fullPath } of files) {
    let data: RawRelationFile;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const a = typeof data.peopleIdA === "string" ? data.peopleIdA : undefined;
    const b = typeof data.peopleIdB === "string" ? data.peopleIdB : undefined;

    if (!a || !pplIds.has(a)) {
      errors.push(
        `REL-2: ${file}: peopleIdA "${data.peopleIdA}" does not resolve to an existing PPL fiche`
      );
    }
    if (!b || !pplIds.has(b)) {
      errors.push(
        `REL-2: ${file}: peopleIdB "${data.peopleIdB}" does not resolve to an existing PPL fiche`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * REL-5 – A relation cites at least one source, each with a tier. A relation
 * resting only on `unverified` sources is reported and published labelled
 * (DEC-055, REQ-169).
 */
export function checkRelationSources(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const { file, fullPath } of collectRelationFiles(datasetRoot)) {
    let data: RawRelationFile;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const sources = Array.isArray(data.sources) ? data.sources : [];
    if (sources.length === 0) {
      errors.push(
        `REL-5: ${file}: cites no source — a relation needs at least one, at any standing`
      );
      continue;
    }

    sources.forEach((source, i) => {
      if (declaredStanding(source?.tier) === null) {
        errors.push(
          `REL-5: ${file}: sources[${i}] must record a tier — one of ${[...SOURCE_STANDINGS].join(", ")}`
        );
      }
    });

    const standing = unauthoritativeStanding(sources);
    if (standing) warnings.push(`REL-5: ${file}: ${standing}`);
  }

  return { ok: errors.length === 0, errors, warnings };
}

/** True when two periods (null = open-ended) overlap. */
function relationPeriodsOverlap(
  aStart: number | null,
  aEnd: number | null,
  bStart: number | null,
  bEnd: number | null
): boolean {
  const s1 = aStart ?? -Infinity;
  const e1 = aEnd ?? Infinity;
  const s2 = bStart ?? -Infinity;
  const e2 = bEnd ?? Infinity;
  return s1 <= e2 && s2 <= e1;
}

/** Unordered pair key for {peopleIdA, peopleIdB}. */
function relationPairKey(a: string, b: string): string {
  return [a, b].sort().join("|");
}

/**
 * REL-1 (HARD) – relation ids must be unique across the corpus.
 * REL-6 (SOFT) – same unordered people pair + same relationType + overlapping
 * period across two files is a duplicate-suspect warning (never an error).
 */
export function checkRelationDuplicates(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  interface RelationRecordForDuplicates {
    file: string;
    peopleIdA?: string;
    peopleIdB?: string;
    relationType?: string;
    startYear: number | null;
    endYear: number | null;
  }

  const seenIds = new Map<string, string>();
  const records: RelationRecordForDuplicates[] = [];

  for (const { file, fullPath } of collectRelationFiles(datasetRoot)) {
    let data: RawRelationFile;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      warnings.push(`${file}: could not parse JSON`);
      continue;
    }

    const id = typeof data.id === "string" ? data.id : undefined;
    if (id) {
      if (seenIds.has(id)) {
        errors.push(
          `REL-1: duplicate relation id "${id}" in ${file} (first seen in ${seenIds.get(id)})`
        );
      } else {
        seenIds.set(id, file);
      }
    }

    records.push({
      file,
      peopleIdA:
        typeof data.peopleIdA === "string" ? data.peopleIdA : undefined,
      peopleIdB:
        typeof data.peopleIdB === "string" ? data.peopleIdB : undefined,
      relationType:
        typeof data.relationType === "string" ? data.relationType : undefined,
      startYear:
        typeof data.period?.startYear === "number"
          ? data.period.startYear
          : null,
      endYear:
        typeof data.period?.endYear === "number" ? data.period.endYear : null,
    });
  }

  for (let i = 0; i < records.length; i++) {
    for (let j = i + 1; j < records.length; j++) {
      const r1 = records[i];
      const r2 = records[j];
      if (!r1.peopleIdA || !r1.peopleIdB || !r2.peopleIdA || !r2.peopleIdB)
        continue;
      if (!r1.relationType || r1.relationType !== r2.relationType) continue;
      if (
        relationPairKey(r1.peopleIdA, r1.peopleIdB) !==
        relationPairKey(r2.peopleIdA, r2.peopleIdB)
      )
        continue;
      if (
        relationPeriodsOverlap(
          r1.startYear,
          r1.endYear,
          r2.startYear,
          r2.endYear
        )
      ) {
        warnings.push(
          `REL-6: ${r1.file} and ${r2.file} share the same people pair, relationType "${r1.relationType}", and overlapping periods — possible duplicate`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * DOS_* dossier fiches — strict shape plus the contradictoire rule.
 *
 * The parser holds the rules; this check is what makes CI run them over the
 * dataset. Two things it adds on top: a slug must be unique across the corpus,
 * because it is the URL segment the one dossier route resolves on, and a fiche
 * whose filename disagrees with its identifier is refused rather than loaded
 * under a name nothing can find it by.
 */
export function checkDossierFicheModel(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const dossierDir = path.join(datasetRoot, "dossiers");

  if (!fs.existsSync(dossierDir)) return { ok: true, errors, warnings };

  const seenSlugs = new Map<string, string>();

  for (const file of fs
    .readdirSync(dossierDir)
    .filter((f) => f.endsWith(".json"))) {
    const fullPath = path.join(dossierDir, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`REQ-114: ${file}: could not parse JSON`);
      continue;
    }

    const parsed = parseDossierFile(raw);
    if (!parsed.success || !parsed.data) {
      for (const message of parsed.errors) {
        errors.push(`REQ-114: ${file}: ${message}`);
      }
      continue;
    }

    const dossier = parsed.data;

    if (file !== `${dossier.id}.json`) {
      errors.push(`REQ-114: ${file}: file should be named ${dossier.id}.json`);
    }

    const claimedBy = seenSlugs.get(dossier.slug);
    if (claimedBy) {
      errors.push(
        `REQ-114: ${file}: slug "${dossier.slug}" is already used by ${claimedBy} — a slug is the address the dossier route resolves on`
      );
    }
    seenSlugs.set(dossier.slug, file);
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * LOC_* place fiches (REQ-193, DEC-069) — strict shape, identifier equal to
 * the filename, and links that resolve. A place points outward to its
 * country (or, for a region, each of its countries) and peoples; nothing points back, so an unresolved link here is the only
 * place the corpus can notice it. A form resting on no `official` or
 * `referenced` source is reported, never refused (DEC-055). The names come
 * from `nameHistory` only; a legacy `names` / `accounts` / `attestations` key
 * is refused by the parser (REQ-196, DEC-071).
 */
export function checkPlaceFicheModel(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const placeDir = path.join(datasetRoot, "lieux");

  if (!fs.existsSync(placeDir)) return { ok: true, errors, warnings };

  const pplIds = loadPplIds(datasetRoot);

  for (const file of fs
    .readdirSync(placeDir)
    .filter((f) => f.endsWith(".json"))) {
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(path.join(placeDir, file), "utf-8"));
    } catch {
      errors.push(`REQ-193: ${file}: could not parse JSON`);
      continue;
    }

    const parsed = parsePlaceFile(raw);
    if (!parsed.success || !parsed.data) {
      for (const message of parsed.errors) {
        errors.push(`REQ-193: ${file}: ${message}`);
      }
      continue;
    }

    const place = parsed.data;

    if (file !== `${place.id}.json`) {
      errors.push(`REQ-193: ${file}: file should be named ${place.id}.json`);
    }

    // A town names one country, a region several; each must have a fiche.
    for (const countryId of place.countryIds ?? [place.countryId]) {
      if (!fs.existsSync(path.join(datasetRoot, "pays", `${countryId}.json`))) {
        errors.push(
          `REQ-193: ${file}: countryId "${countryId}" does not resolve to an existing country fiche`
        );
      }
    }

    for (const { peopleId } of place.associatedPeoples) {
      if (!pplIds.has(peopleId)) {
        errors.push(
          `REQ-193: ${file}: peopleId "${peopleId}" does not resolve to an existing PPL fiche`
        );
      }
    }

    for (const name of place.nameHistory.names) {
      const standing = unauthoritativeStanding(
        name.accounts.flatMap((account) => account.sources)
      );
      if (standing) {
        warnings.push(`REQ-193: ${file}: form "${name.nameText}" ${standing}`);
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * WRD_* word fiches (REQ-196) — the free type of doctrine §2: a word whose
 * history explains Africa through its names without fitting the six classes
 * (racisme, nation, État, esclavage). Strict shape, identifier equal to the
 * filename, related subjects that resolve. Unlike every other class the
 * `nameHistory` block is required here: a word fiche exists only to tell the
 * history of the word. The block's own shape is held by checkNameHistoryBlocks.
 */
const WORD_FICHE_KEYS = [
  "_meta",
  "id",
  "nameMain",
  "wordLanguage",
  "definition",
  "relatedSubjects",
  "nameHistory",
  "gaps",
  "sources",
];

// Every directory a related subject may live in, read by `id` so a word can
// point at any class without a per-class rule.
const RELATED_SUBJECT_DIRECTORIES = [
  "peuples",
  "langues",
  "famille_linguistique",
  "pays",
  "patronymes",
  "lieux",
  "mots",
];

function collectFicheIds(datasetRoot: string): Set<string> {
  const ids = new Set<string>();
  for (const directory of RELATED_SUBJECT_DIRECTORIES) {
    for (const fullPath of collectJsonFiles(
      path.join(datasetRoot, directory)
    )) {
      const fiche = readFiche(fullPath);
      if (fiche && typeof fiche.id === "string") ids.add(fiche.id);
    }
  }
  return ids;
}

export function checkWordFicheModel(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const wordDir = path.join(datasetRoot, "mots");

  if (!fs.existsSync(wordDir)) return { ok: true, errors, warnings };

  const ficheIds = collectFicheIds(datasetRoot);

  for (const file of fs
    .readdirSync(wordDir)
    .filter((f) => f.endsWith(".json"))) {
    const word = readFiche(path.join(wordDir, file));
    if (!word) {
      errors.push(`REQ-196: ${file}: could not parse JSON`);
      continue;
    }

    const unknownKeys = Object.keys(word).filter(
      (key) => !WORD_FICHE_KEYS.includes(key)
    );
    if (unknownKeys.length > 0) {
      errors.push(
        `REQ-196: ${file}: keys not in modele-mot.json: ${unknownKeys.join(", ")}`
      );
    }

    const id = typeof word.id === "string" ? word.id : "";
    if (!/^WRD_[A-Z0-9_]+$/.test(id)) {
      errors.push(`REQ-196: ${file}: id "${id}" must match WRD_[A-Z0-9_]+`);
    } else if (file !== `${id}.json`) {
      errors.push(`REQ-196: ${file}: file should be named ${id}.json`);
    }

    if (typeof word.nameMain !== "string" || word.nameMain.trim() === "") {
      errors.push(`REQ-196: ${file}: nameMain is required`);
    }

    if (!("nameHistory" in word) || word.nameHistory == null) {
      errors.push(
        `REQ-196: ${file}: nameHistory is required — a word fiche exists to tell the history of the word`
      );
    }

    const related = Array.isArray(word.relatedSubjects)
      ? word.relatedSubjects
      : [];
    for (const subject of related) {
      const subjectId =
        subject && typeof subject === "object"
          ? (subject as { id?: unknown }).id
          : undefined;
      if (typeof subjectId !== "string" || !ficheIds.has(subjectId)) {
        errors.push(
          `REQ-196: ${file}: related subject "${String(subjectId)}" does not resolve to an existing fiche`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

// ─── Shared nameHistory block (REQ-196, ARCH-028) ────────────────────────────

// Every directory holding a named-subject fiche. Each class carries the block
// with the same shape, so one parser holds them all.
const NAME_HISTORY_FICHE_DIRECTORIES = [
  "peuples",
  "langues",
  "famille_linguistique",
  "pays",
  "patronymes",
  "lieux",
  "mots",
];

// Where a class keeps the name a fiche's subject gives itself, beside its
// nameHistory. Countries, languages and the other classes have no such field.
const SELF_APPELLATION_SECTION: Readonly<Record<string, string>> = {
  peuples: "appellations",
  famille_linguistique: "decolonialHeader",
};

// True only when the field is there and empty: a fiche without the section
// says nothing about its self-name, and the block's own checks cover it.
function recordsNoSelfAppellation(
  fiche: Record<string, unknown>,
  directory: string
): boolean {
  const sectionKey = SELF_APPELLATION_SECTION[directory];
  const content = fiche.content as Record<string, unknown> | undefined;
  const section = sectionKey ? content?.[sectionKey] : undefined;
  if (!section || typeof section !== "object") return false;
  if (!("selfAppellation" in section)) return false;
  const value = (section as { selfAppellation?: unknown }).selfAppellation;
  return value === null || (typeof value === "string" && !value.trim());
}

// « Usage décrit au présent par l'auteur »: the author's present is the year
// the cited work came out, which a reader cannot see from the label.
const AUTHOR_PRESENT_LABEL = /\bau présent par\b/i;

/**
 * REQ-196 — every fiche that declares `nameHistory` passes the one shared
 * schema. A fiche without the block is not a defect: it is filled subject by
 * subject during enrichment. The errors name the fiche and, through the
 * parser, the form, so a contradicting pair of births is found without
 * opening the file.
 */
export function checkNameHistoryBlocks(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const directory of NAME_HISTORY_FICHE_DIRECTORIES) {
    for (const fullPath of collectJsonFiles(
      path.join(datasetRoot, directory)
    )) {
      const fiche = readFiche(fullPath);
      if (!fiche || !("nameHistory" in fiche)) continue;

      const file = path.relative(datasetRoot, fullPath);
      const parsed = parseNameHistory(fiche.nameHistory);
      for (const message of parsed.errors) {
        errors.push(`REQ-196: ${file}: ${message}`);
      }
      if (!parsed.success) continue;

      // Carried over from the retired noms/ checks (FR54-endonym,
      // FR53-dup): a people's history names the name it gives itself, and
      // no block tells one name twice — the readers key names by their text.
      const names = parsed.data.names;
      const selfNameUnknown = parsed.data.selfNameUnknown === true;
      if (
        directory === "peuples" &&
        !selfNameUnknown &&
        !names.some((name) => name.selfGiven)
      ) {
        errors.push(
          `REQ-196: ${file}: nameHistory names no name the people gives itself (selfGiven)`
        );
      }
      if (selfNameUnknown) {
        for (const { nameText } of names.filter((name) => name.selfGiven)) {
          errors.push(
            `REQ-196: ${file}: nameHistory declares selfNameUnknown, but "${nameText}" is self-given`
          );
        }
      }
      // The hero prints the fiche's selfAppellation (« Auto-appellation :
      // non renseigné » when it is empty) while the result page marks a
      // self-given name « le nom qu'ils se donnent »: the two must not
      // disagree (FLG_MANDE, triage of 2026-10-17).
      const selfGivenNames = names.filter((name) => name.selfGiven);
      // A composite people fiche can preserve several names that distinct
      // communities give themselves without having one collective
      // self-appellation. An empty single-name field is valid in that case;
      // choosing one would claim it names the whole composite.
      const compositeHasSeveralSelfNames =
        directory === "peuples" && selfGivenNames.length > 1;
      if (
        recordsNoSelfAppellation(fiche, directory) &&
        !compositeHasSeveralSelfNames
      ) {
        for (const { nameText } of selfGivenNames) {
          errors.push(
            `REQ-178: ${file}: "${nameText}" is self-given in nameHistory, but the fiche's selfAppellation is empty — name the self-name in both, or mark neither`
          );
        }
      }
      for (const { nameText, accounts } of names) {
        accounts.forEach((account, index) => {
          if (AUTHOR_PRESENT_LABEL.test(account.period.label)) {
            errors.push(
              `REQ-178: ${file}: "${nameText}" #${index}: the period label « ${account.period.label} » places nothing — date it by the cited work (« Usage décrit en <année> ») or say what the account tells`
            );
          }
        });
      }
      const seen = new Set<string>();
      for (const { nameText } of names) {
        if (seen.has(nameText)) {
          errors.push(
            `REQ-196: ${file}: nameHistory tells the name "${nameText}" twice`
          );
        }
        seen.add(nameText);
      }

      // A warning, not an error: the accounts left without an era are the
      // ones whose territory or date the colonial-periods table cannot
      // settle, listed for the operator. A new account lands in this list
      // until someone decides its era.
      let undecidedCount = 0;
      const undecided = names.flatMap(({ nameText, accounts }) => {
        const indexes = accounts.flatMap((account, index) =>
          account.era === undefined ? [`#${index}`] : []
        );
        undecidedCount += indexes.length;
        return indexes.length > 0
          ? [`"${nameText}" ${indexes.join(", ")}`]
          : [];
      });
      if (undecidedCount > 0) {
        warnings.push(
          `REQ-196: ${file}: ${undecidedCount} nameHistory account(s) declare no era (docs/editorial/strategy/colonial-periods.md): ${undecided.join("; ")}`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * REQ-220 — every account of every fiche carries its own `accountId`, unique
 * within the fiche across all its names: a reader's discussion is keyed on
 * it, so an account without one cannot be discussed and two sharing one
 * would share a thread. The format is held by the shared schema
 * (checkNameHistoryBlocks); this check reads the raw block so a fiche the
 * schema refuses for another reason is still checked here.
 */
// @req REQ-220
export function checkAccountIds(datasetRoot: string): ValidationResult {
  const errors: string[] = [];

  for (const directory of NAME_HISTORY_FICHE_DIRECTORIES) {
    for (const fullPath of collectJsonFiles(
      path.join(datasetRoot, directory)
    )) {
      const fiche = readFiche(fullPath);
      const names = (
        fiche?.nameHistory as
          | {
              names?: Array<{
                nameText?: unknown;
                accounts?: Array<{
                  accountId?: unknown;
                  period?: { label?: unknown };
                }>;
              }>;
            }
          | undefined
      )?.names;
      if (!Array.isArray(names)) continue;

      const file = path.relative(datasetRoot, fullPath);
      const holders = new Map<string, string>();
      for (const name of names) {
        (Array.isArray(name?.accounts) ? name.accounts : []).forEach(
          (account, index) => {
            const label = `"${String(name.nameText)}" account #${index} (${String(account?.period?.label)})`;
            const id = account?.accountId;
            if (typeof id !== "string" || !id) {
              errors.push(`REQ-220: ${file}: ${label} has no accountId`);
              return;
            }
            const holder = holders.get(id);
            if (holder) {
              errors.push(
                `REQ-220: ${file}: ${label} reuses accountId "${id}", already held by ${holder}`
              );
              return;
            }
            holders.set(id, `"${String(name.nameText)}" account #${index}`);
          }
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

/** REQ-178 — name fields hold one appellation atom, not packed notes or lists. */
export function checkSingleNameAppellations(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];

  for (const { flgFolder, file, fullPath } of collectPplFiles(datasetRoot)) {
    const fiche = readFiche(fullPath);
    if (!fiche) continue;

    const appellations = (fiche.content as Record<string, unknown> | undefined)
      ?.appellations;
    if (!appellations || typeof appellations !== "object") continue;

    const section = appellations as Record<string, unknown>;
    const fichePath = `peuples/${flgFolder}/${file}`;
    const selfAppellation = section.selfAppellation;
    if (
      selfAppellation !== undefined &&
      selfAppellation !== null &&
      selfAppellation !== "" &&
      !isSingleNameAppellation(selfAppellation)
    ) {
      errors.push(
        `REQ-178: ${fichePath}: content.appellations.selfAppellation contains more than one name or a note: ${JSON.stringify(selfAppellation)}`
      );
    }

    for (const field of ["exonyms", "spellingAliases"] as const) {
      const values = section[field];
      if (values === undefined || values === null) continue;
      if (!Array.isArray(values)) {
        errors.push(
          `REQ-178: ${fichePath}: content.appellations.${field} must be an array of single names: ${JSON.stringify(values)}`
        );
        continue;
      }
      values.forEach((value, index) => {
        if (!isSingleNameAppellation(value, { allowTrailingGloss: true })) {
          errors.push(
            `REQ-178: ${fichePath}: content.appellations.${field}[${index}] contains more than one name or a note: ${JSON.stringify(value)}`
          );
        }
      });
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

// ─── French accents in fiche prose (triage of 2026-10-17) ────────────────────

// A letter or digit on either side means the match is inside another word.
const W_BEFORE = "(?<![\\p{L}\\p{N}])";
const W_AFTER = "(?![\\p{L}\\p{N}])";
// « il fonde », « il nomme » are French without an accent; only the past
// participle needs one, so those two count after an auxiliary or before
// « par ».
const AUXILIARY =
  "(?:a|ont|avait|avaient|est|sont|fut|furent|été|ete|était|etait|étaient|etaient|être|etre|sera|serait|soit)\\s+";
// « on s'y nomme par la filiation » is the present tense, not a participle.
const NOT_REFLEXIVE = `(?<!${W_BEFORE}(?:se|me|te|nous|vous|s['’]y|s['’]en)\\s+)`;

/**
 * French words the fiches printed without their accent, and the French names
 * of countries (« Sénégal »). Each spelling is French only once accented, so
 * a match in French prose is a fault. The list is fixed on purpose and holds
 * no African place or people name: a general spell-checker would flag those,
 * and a place keeps the spelling its fiche gives it (Benin City, the Edo
 * kingdom of Benin, Tillabery, Segou).
 */
const UNACCENTED_FRENCH: ReadonlyArray<{ spelling: string; word: string }> = [
  { spelling: "etats?", word: "État, état" },
  { spelling: "regions?", word: "région" },
  { spelling: "majorite", word: "majorité" },
  { spelling: "siecles?", word: "siècle" },
  { spelling: "voltaique", word: "voltaïque" },
  { spelling: "fondees?", word: "fondée" },
  {
    spelling: `(?:(?<=${W_BEFORE}${AUXILIARY})fondes?|${NOT_REFLEXIVE}fondes?(?=\\s+par${W_AFTER}))`,
    word: "fondé",
  },
  { spelling: "nommees?", word: "nommée" },
  {
    spelling: `(?:(?<=${W_BEFORE}${AUXILIARY})nommes?|${NOT_REFLEXIVE}nommes?(?=\\s+par${W_AFTER}))`,
    word: "nommé",
  },
  { spelling: "appelee?s?", word: "appelé" },
  { spelling: "designee?s?|designer|designait|designaient", word: "désigné" },
  { spelling: "a partir", word: "à partir" },
  { spelling: "deja", word: "déjà" },
  { spelling: "egalement", word: "également" },
  { spelling: "senegambien(?:ne)?s?", word: "sénégambien" },
  { spelling: "sahelien(?:ne)?s?", word: "sahélien" },
  { spelling: "guinee", word: "Guinée" },
  { spelling: "senegal", word: "Sénégal" },
  { spelling: "ethiopie", word: "Éthiopie" },
  { spelling: "erythr[eé]e", word: "Érythrée" },
];

const UNACCENTED_FRENCH_PATTERNS = UNACCENTED_FRENCH.map(
  ({ spelling, word }) => ({
    pattern: new RegExp(`${W_BEFORE}(?:${spelling})${W_AFTER}`, "giu"),
    word,
  })
);

// What a fiche quotes and where it links keep their own spelling.
const QUOTED_OR_LINKED = /«[^»]*»|“[^”]*”|"[^"]*"|https?:\/\/\S+/gu;

// The fiche's own prose: the name history's sentences, the summary, the
// chapters of history and culture. Names, sources and titles are left out.
const PROSE_CHAPTERS = [
  "origins",
  "historicalRole",
  "historyAndOrigins",
  "historicalFacts",
  "culture",
];
const NOT_PROSE_KEYS = new Set(["sources", "source", "url", "title"]);

function proseStrings(value: unknown, where: string): Array<[string, string]> {
  if (typeof value === "string") return [[where, value]];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      proseStrings(item, `${where}[${index}]`)
    );
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      NOT_PROSE_KEYS.has(key) ? [] : proseStrings(item, `${where}.${key}`)
    );
  }
  return [];
}

function ficheProse(fiche: Record<string, unknown>): Array<[string, string]> {
  const prose: Array<[string, string]> = [];
  const history = fiche.nameHistory as
    | {
        summary?: unknown;
        names?: Array<{ shortLine?: unknown; accounts?: unknown[] }>;
      }
    | undefined;
  if (typeof history?.summary === "string") {
    prose.push(["nameHistory.summary", history.summary]);
  }
  (Array.isArray(history?.names) ? history.names : []).forEach((name, i) => {
    if (typeof name?.shortLine === "string") {
      prose.push([`nameHistory.names[${i}].shortLine`, name.shortLine]);
    }
    (Array.isArray(name?.accounts) ? name.accounts : []).forEach(
      (account, j) => {
        const statement = (account as { statement?: unknown })?.statement;
        if (typeof statement === "string") {
          prose.push([
            `nameHistory.names[${i}].accounts[${j}].statement`,
            statement,
          ]);
        }
      }
    );
  });
  if (typeof fiche.summary === "string") prose.push(["summary", fiche.summary]);
  const content = (fiche.content ?? {}) as Record<string, unknown>;
  for (const chapter of PROSE_CHAPTERS) {
    prose.push(...proseStrings(content[chapter], `content.${chapter}`));
  }
  return prose;
}

function unaccentedWords(text: string): Array<{ found: string; word: string }> {
  const masked = text.replace(QUOTED_OR_LINKED, (span) =>
    " ".repeat(span.length)
  );
  return UNACCENTED_FRENCH_PATTERNS.flatMap(({ pattern, word }) =>
    [...masked.matchAll(pattern)].map((match) => ({
      index: match.index ?? 0,
      found: match[0],
      word,
    }))
  )
    .sort((a, b) => a.index - b.index)
    .map(({ found, word }) => ({ found, word }));
}

const UNACCENTED_FRENCH_BASELINE_FILE = path.join(
  __dirname,
  "data/unaccentedFrenchBaseline.json"
);

/** The fiches still to fix, with the count each may hold until then. */
function loadUnaccentedFrenchBaseline(): Record<string, number> {
  const recorded = JSON.parse(
    fs.readFileSync(UNACCENTED_FRENCH_BASELINE_FILE, "utf-8")
  ) as { fiches: Record<string, number> };
  return recorded.fiches;
}

/**
 * REQ-178 — the fiches' French prose carries its accents (« siècle », not
 * « siecle »). Thousands of words predate the check, so the backlog is a
 * two-edge ratchet held fiche by fiche: a fiche above its recorded count, or
 * absent from the backlog with a fault, fails; a fiche below it fails too,
 * until its entry is lowered in the same change, so a fix cannot be undone.
 */
export function checkUnaccentedFrenchProse(
  datasetRoot: string,
  baseline: Record<string, number> = loadUnaccentedFrenchBaseline()
): ValidationResult {
  const errors: string[] = [];
  const counts = new Map<string, number>();

  for (const directory of NAME_HISTORY_FICHE_DIRECTORIES) {
    for (const fullPath of collectJsonFiles(
      path.join(datasetRoot, directory)
    )) {
      if (path.basename(fullPath).startsWith("_")) continue;
      const fiche = readFiche(fullPath);
      if (!fiche || typeof fiche !== "object" || Array.isArray(fiche)) continue;

      const file = path
        .relative(datasetRoot, fullPath)
        .split(path.sep)
        .join("/");
      const faults = ficheProse(fiche).flatMap(([where, text]) =>
        unaccentedWords(text).map(
          ({ found, word }) => `${where} « ${found} » (${word})`
        )
      );
      counts.set(file, faults.length);
      const allowed = baseline[file] ?? 0;
      if (faults.length > allowed) {
        errors.push(
          `REQ-178: ${file}: ${faults.length} French word(s) without their accent, above its backlog of ${allowed}: ${faults.join("; ")}`
        );
      }
    }
  }

  for (const [file, allowed] of Object.entries(baseline)) {
    const count = counts.get(file) ?? 0;
    if (count < allowed) {
      errors.push(
        `REQ-178: ${file}: ${count} French word(s) without their accent, below its backlog of ${allowed} — lower its entry in scripts/data/unaccentedFrenchBaseline.json to ${count}, or remove it at 0`
      );
    }
  }

  const remaining = Object.values(baseline).reduce((sum, n) => sum + n, 0);
  const warnings =
    remaining > 0
      ? [
          `REQ-178: ${remaining} French word(s) without their accent remain in ${Object.keys(baseline).length} fiche(s), listed in scripts/data/unaccentedFrenchBaseline.json`,
        ]
      : [];

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * True when a source is `official` or `referenced`. `unverified` and the
 * unadjudicated `needs_review` are legal standings that publish; they only
 * decide whether a record is reported as resting on neither.
 */
function isAuthoritativeTier(tier: unknown): boolean {
  const normalized = normalizedSourceTier(tier);
  return normalized === "official" || normalized === "referenced";
}

/**
 * The standing a source declares, or null when it declares none a reader
 * could be shown — the one thing about a source's standing that still fails.
 */
function declaredStanding(tier: unknown): string | null {
  return tier === "needs_review" ? tier : normalizedSourceTier(tier);
}

/**
 * DEC-055: a record resting on no `official` or `referenced` source is
 * published and labelled, so the gates report the standings a reader will see
 * instead of refusing the record. Null when there is nothing to report.
 */
function unauthoritativeStanding(
  sources: ReadonlyArray<{ tier?: unknown } | null | undefined>
): string | null {
  if (sources.some((source) => isAuthoritativeTier(source?.tier))) return null;
  const standings = [
    ...new Set(
      sources
        .map((source) => declaredStanding(source?.tier))
        .filter((standing): standing is string => standing !== null)
    ),
  ];
  if (standings.length === 0) return null;
  return `rests only on sources at standing ${standings
    .map((standing) => `"${standing}"`)
    .join(", ")} — published and labelled as such`;
}

/**
 * Normalises a source's `tier` to the current vocabulary.
 *
 * Some fiches still carry the retired numeric axis (tier 1/2) beside the
 * current official/referenced/unverified vocabulary (see the Source Tier
 * Policy) — `ficheSourceTierSchema` already accepts both when parsing, so
 * this validator has to recognise both too. Returns null for anything that
 * is neither (missing, malformed).
 */
function normalizedSourceTier(tier: unknown): SourceTier | null {
  if (tier === 1 || tier === "1") return "official";
  if (tier === 2 || tier === "2") return "referenced";
  if (tier === "official" || tier === "referenced" || tier === "unverified") {
    return tier;
  }
  return null;
}

/**
 * REQ-133/REQ-134 — strict per-name PAT_* fiche model.
 *
 * The parser is the single shape contract. This integration only discovers
 * corpus files and gives parser errors stable, file-qualified gate messages.
 */
export function checkPatronymeFicheModel(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const dir = path.join(datasetRoot, "patronymes");

  if (!fs.existsSync(dir)) return { ok: true, errors, warnings };

  for (const file of fs
    .readdirSync(dir)
    .filter((name) => /^PAT_[A-Z0-9_]+\.json$/.test(name))) {
    const fullPath = path.join(dir, file);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`PAT-model: ${file}: could not parse JSON`);
      continue;
    }

    const parsed = parsePatronymeFile(raw);
    if (!parsed.success) {
      for (const error of parsed.errors ?? []) {
        errors.push(`PAT-model: ${file}: ${error.path}: ${error.message}`);
      }
      continue;
    }

    if (file !== `${parsed.data?.id}.json`) {
      errors.push(
        `PAT-model: ${file}: filename must match patronyme id ${parsed.data?.id}.json`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

// ─── Language model (ETNI-1503) ───────────────────────────────────────────────

const LANGUAGE_SOURCE_TIERS = new Set(["official", "referenced", "unverified"]);

function collectLanguageFiles(
  datasetRoot: string
): Array<{ file: string; fullPath: string }> {
  const dir = path.join(datasetRoot, "langues");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((file) => ({ file, fullPath: path.join(dir, file) }));
}

/**
 * ETNI-1503 AC1 — a language fiche requires a valid ISO 639-3 id (matching its
 * filename), a family reference resolving to an existing famille_linguistique/
 * fiche, and an explicit tier on every source.
 */
export function checkLanguageModel(datasetRoot: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const files = collectLanguageFiles(datasetRoot);
  if (files.length === 0) return { ok: true, errors, warnings };

  const flgIds = loadFlgIds(datasetRoot);

  for (const { file, fullPath } of files) {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`${file}: could not parse JSON`);
      continue;
    }

    const id = typeof data.id === "string" ? data.id : undefined;
    const expectedId = path.basename(file, ".json");
    if (!id || !ISO_639_3_PATTERN.test(id)) {
      errors.push(
        `LNG-iso: ${file}: id "${data.id}" is missing or is not a valid ISO 639-3 code (expected 3 lowercase letters)`
      );
    } else if (id !== expectedId) {
      errors.push(
        `LNG-iso: ${file}: id "${id}" does not match its filename "${expectedId}.json"`
      );
    }

    const familyId =
      typeof data.familyId === "string" ? data.familyId : undefined;
    if (!familyId || !flgIds.has(familyId)) {
      errors.push(
        `LNG-family: ${file}: familyId "${data.familyId}" does not resolve to an existing fiche under famille_linguistique/`
      );
    }

    const content = data.content as { sources?: unknown } | undefined;
    const sources = Array.isArray(content?.sources) ? content!.sources : [];
    sources.forEach((source, i) => {
      const tier = (source as { tier?: unknown })?.tier;
      if (typeof tier !== "string" || !LANGUAGE_SOURCE_TIERS.has(tier)) {
        errors.push(
          `LNG-tier: ${file}: content.sources[${i}] carries no valid tier ("official" | "referenced" | "unverified")`
        );
      }
    });
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * ETNI-1503 AC2 — a language and a family are different objects: a language
 * fiche that borrows a family-only field (or omits a required language field)
 * is rejected. Same top-key / content-key diff as validateMigrationEvents.
 */
export function checkLanguageStrictSchema(
  datasetRoot: string,
  modelPath: string
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const files = collectLanguageFiles(datasetRoot);
  if (files.length === 0) return { ok: true, errors, warnings };

  if (!fs.existsSync(modelPath)) {
    return {
      ok: false,
      errors: [`Language model not found at ${modelPath}`],
      warnings: [],
    };
  }

  let model: { content?: Record<string, unknown>; [key: string]: unknown };
  try {
    model = JSON.parse(fs.readFileSync(modelPath, "utf-8"));
  } catch {
    return {
      ok: false,
      errors: [`Could not parse language model at ${modelPath}`],
      warnings: [],
    };
  }

  const modelTopKeys = new Set(Object.keys(model).filter((k) => k !== "_meta"));
  const modelContentKeys = new Set(Object.keys(model.content ?? {}));

  for (const { file, fullPath } of files) {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
    } catch {
      errors.push(`${file}: could not parse JSON`);
      continue;
    }

    const ficheTopKeys = new Set(
      Object.keys(data).filter((key) => key !== "_meta")
    );
    const missingTop = [...modelTopKeys].filter(
      (k) => !ficheTopKeys.has(k) && !OPTIONAL_TOP_LEVEL_KEYS.has(k)
    );
    const extraTop = [...ficheTopKeys].filter((k) => !modelTopKeys.has(k));
    if (missingTop.length || extraTop.length) {
      errors.push(
        `LNG-schema: ${file}: top-level keys do not match modele-langue.json (missing: ${
          missingTop.join(", ") || "none"
        }; unexpected: ${extraTop.join(", ") || "none"})`
      );
    }

    if (data.content && typeof data.content === "object") {
      const ficheContentKeys = new Set(
        Object.keys(data.content as Record<string, unknown>)
      );
      const missingContent = [...modelContentKeys].filter(
        (k) => !ficheContentKeys.has(k) && !OPTIONAL_CONTENT_KEYS.has(k)
      );
      const extraContent = [...ficheContentKeys].filter(
        (k) => !modelContentKeys.has(k)
      );
      if (missingContent.length || extraContent.length) {
        errors.push(
          `LNG-schema: ${file}: content keys do not match modele-langue.json (missing: ${
            missingContent.join(", ") || "none"
          }; unexpected: ${extraContent.join(", ") || "none"})`
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

// ─── People, family and country strict models ────────────────────────────────

export type StrictModelKind = "peuple" | "famille_linguistique" | "pays";

// Each kind is held on its top level, its `content` level, and the one nested
// section where the drift was measured: people fiches carry four appellation
// keys the model moved elsewhere, family fiches lack four decolonialHeader
// keys, and countries lack culture.mainLanguages.
const STRICT_MODEL_KINDS: Record<
  StrictModelKind,
  { directory: string; modelFile: string; nestedSection: string }
> = {
  peuple: {
    directory: "peuples",
    modelFile: "modele-peuple.json",
    nestedSection: "appellations",
  },
  famille_linguistique: {
    directory: "famille_linguistique",
    modelFile: "modele-linguistique.json",
    nestedSection: "decolonialHeader",
  },
  pays: {
    directory: "pays",
    modelFile: "modele-pays.json",
    nestedSection: "culture",
  },
};

/**
 * Key-level drift from each strict model, measured 2026-09-14: one count per
 * fiche per key that is missing from the fiche or absent from the model.
 *
 * The drift is an editorial program (conform the fiches, or amend a model
 * deliberately), so it is held rather than fixed. A ratchet with two edges,
 * like `RETIRED_CIA_FACTBOOK_URL_CEILING`: above it, a fiche drifted further;
 * below it, a burn-down landed and the constant must follow in the same
 * change. At 0 for a kind, replace its ratchet with a plain error.
 */
export const STRICT_MODEL_DRIFT_CEILINGS: Readonly<
  Record<StrictModelKind, number>
> = {
  // 7048 -> 7039 on 2026-09-23: PPL_DYULA.json deleted (accidental duplicate
  // of PPL_DIOULA, merged into it — see docs/editorial for the classification
  // and demography ledger entries removed in the same change).
  // 7039 -> 7041 on 2026-09-29: PPL_DIAWAMBE.json added. It omits two
  // optional keys the model says to leave out until they apply
  // (`externalIdentifiers` with no unambiguous match, `historicalAffiliation`
  // for a people with a defensible linguistic family), one count each like
  // every fiche that omits them.
  // 7041 -> 7025 on 2026-09-29: spelling aliases and missing appellation keys
  // filled on the most-searched peoples, each one a key the model declares.
  // 7006 -> 7005 on 2026-10-07: PPL_TIV gained `spellingAliases` when the
  // spelling note was moved out of its self-appellation.
  // 7005 -> 7004 on 2026-10-07: PPL_BAOULE gained `spellingAliases` for the
  // 19th-century spellings its sources attest.
  // 7004 -> 6995 on 2026-10-10: PPL_JOLA, a duplicate of PPL_DIOLA, was
  // folded into it and retired with the model keys it lacked.
  // 6995 -> 6868 on 2026-10-10: fourteen duplicate fiches (Sotho, Tswana,
  // Zulu, Xhosa, Ashanti, Dagaaba, Kongo, Umbundu, Tonga, Hutu, Swahili,
  // Brong) were folded into their keepers and retired with the keys they lacked.
  // 6868 -> 6733 on 2026-10-11: fifteen more duplicate fiches (Lango, Gurma,
  // Fula of the forest, Kikongo, two Ndebele, Northern Sotho, Tshokwe, Karanga,
  // two Yao, two Lomwe, Kirundi Tutsi, Luo) were folded into their keepers and
  // retired with the keys they lacked.
  // 6733 -> 6514 on 2026-10-11: twenty-four duplicate fiches of waves 4 and 5
  // (Sena, Ndau, Kongo of Brazzaville, Gio, Humbe, Manyika, Azande, Agni,
  // Makonde, Teda, !Kung, Lwena, Korekore, Tswa, Abron, Kullo, Lunda Norte,
  // Ronga, Attié, Luo-Bantu) were folded and retired with the keys they lacked.
  // 6514 -> 6469 on 2026-10-11: five duplicate fiches of wave 6 (Lala-Bisa,
  // Papelo, Songhay macro-group, Krahn, Nyasa) were folded and retired.
  // 6469 -> 6385 on 2026-10-11: ten duplicate fiches of wave 8 were folded and
  // retired with the keys they lacked; the Afizere fiche split from Jarawa
  // carries every key.
  // 6385 -> 6285 on 2026-10-12: eleven duplicate fiches of wave 10 were folded
  // and retired with the keys they lacked; PPL_SWAHILI_YEMEN became
  // PPL_MUWALLADEEN.
  // 6285 -> 6249 the same day: the Khainai, Koyra, Yerima and Kirdi fiches of
  // wave 12 were folded or retired with the keys they lacked.
  // 6249 -> 6049 on 2026-10-14: twenty-one people fiches of waves 14 to 19,
  // folded or withdrawn, left with the model keys they lacked.
  // 6049 -> 6039 on 2026-10-14: PPL_NABT, folded into PPL_NABDAM, left with
  // the model keys it lacked.
  // 6039 -> 5964 on 2026-10-18: PPL_MUCUBAL, folded into PPL_MUCUVAL, and
  // the seven people fiches withdrawn after wave 24 left with the model keys
  // they lacked.
  // 5964 -> 5968 on 2026-10-18: PPL_MAKA and PPL_NJEM added after wave 24.
  // Each omits `historicalAffiliation`, which the model says to leave out for
  // a people with a defensible linguistic family, and `classificationStatus`,
  // which it says to leave out until the fiche has been reviewed.
  // 5968 -> 5920 on 2026-10-19: ETNI-2135 records `spellingAliases` on 48
  // people fiches whose sources already attest those forms.
  // 5920 -> 5893 on 2026-11-03: premium batch 01 (Kongo, Akyé, Diola, Bono,
  // Dan, Chokwe, Sena, Songhaï) filled the model keys those fiches lacked.
  // 5893 -> 5833 the same day: premium batch 03 (Gourmantché, Kissi, Nande,
  // Bissa, Boliwa, Yaka, Saho, Guéré) did the same and dropped four non-model
  // appellation keys each.
  // 5833 -> 5646 on 2026-11-08: the consolidated premium peoples batches 02
  // to 08 filled the model keys of their fiches and dropped non-model ones.
  // 5646 -> 5618 on 2026-12-02: the consolidated premium peoples and
  // surnames batches of November did the same for their fiches.
  // 5618 -> 5617 on 2026-12-03: the six batches held back from that
  // consolidation.
  peuple: 5617,
  // 108 -> 105 on 2026-09-19: FLG_KHOE gained `classificationStatus`,
  // `originOfHistoricalTerm` and `whyProblematic` when its historical
  // appellations were written from the sources it cites. 105 -> 104 the next
  // day, when FLG_BERBERE gained `originOfHistoricalTerm` the same way.
  // 104 -> 88 on 2026-11-03: premium batch 05 filled the model keys that
  // FLG_SEMITIQUE, FLG_SONGHAY, FLG_SOUDANIQUECENTRAL, FLG_TCHADIQUE and
  // FLG_TUU lacked (each declares `content.gaps`, counted once as unexpected;
  // FLG_SONGHAY still omits `classificationStatus`, no source finding the
  // name problematic).
  // 104 -> 81 on 2026-11-03: the premium pass on FLG_MANDE, FLG_BERBERE,
  // FLG_AFROASIATIQUE, FLG_ATLANTIQUE and FLG_AUSTRONESIENNE filled the four
  // decolonialHeader keys every family lacked (linkWithFamily,
  // geographicArea, numberOfLanguages, totalSpeakers), and FLG_MANDE and
  // FLG_BERBERE gained whyProblematic, FLG_BERBERE classificationStatus.
  // 65 -> 7 on 2026-11-08: the consolidated premium families batches 02 to 04
  // filled every model key on their fifteen fiches.
  famille_linguistique: 7,
  // 13 -> 9 on 2026-09-29: `culture.mainLanguages` added on Mali, Senegal,
  // Burundi and the Republic of the Congo from an official toponymic factfile.
  // 9 -> 8 on 2026-10-26: `culture.mainLanguages` added on the DR Congo, its
  // four constitutional national languages beside French.
  // 8 -> 7 on 2026-11-03: `culture.mainLanguages` added on Madagascar,
  // Malagasy and French, from Glottolog and the Constitution.
  // 7 -> 6 on 2026-11-03: `culture.mainLanguages` added on Kenya, Swahili and
  // English (Constitution of Kenya 2010, art. 7) and the main census languages.
  // 6 -> 0 on 2026-11-08: the consolidated premium countries batches gave
  // every country fiche its `culture.mainLanguages`, read in its constitution
  // or census (the Comoros, South Africa, Tanzania and the rest).
  pays: 0,
};

// Authoring blocks no model declares: `_meta` is curator metadata, exempt
// exactly as in the language check.
const AUTHORING_KEYS = new Set(["_meta"]);

// Top-level keys a model declares that a fiche may leave out without
// drifting. `nameHistory` is written subject by subject during enrichment
// (REQ-196); its absence is the starting state of every fiche, not drift.
const OPTIONAL_TOP_LEVEL_KEYS: ReadonlySet<string> = new Set(["nameHistory"]);

// Keys a model documents under `content` that a fiche may leave out without
// drifting: the page has a fallback for each, so absence is not a defect and
// must not be counted against the strict-model ceilings.
const OPTIONAL_CONTENT_KEYS: ReadonlySet<string> = new Set([
  "searchAnswer",
  "speakers",
  "originDebated",
  // What the sources leave unknown (brief 3): most fiches declare none.
  "gaps",
]);

function declaredKeys(value: unknown): Set<string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return new Set();
  }
  return new Set(Object.keys(value).filter((key) => !AUTHORING_KEYS.has(key)));
}

function strictModelFiches(
  datasetRoot: string,
  kind: StrictModelKind
): Array<{ file: string; fullPath: string }> {
  const { directory } = STRICT_MODEL_KINDS[kind];
  if (kind === "peuple") {
    return collectPplFiles(datasetRoot).map(
      ({ flgFolder, file, fullPath }) => ({
        file: `${directory}/${flgFolder}/${file}`,
        fullPath,
      })
    );
  }
  const dir = path.join(datasetRoot, directory);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json") && !name.startsWith("_"))
    .sort()
    .map((name) => ({
      file: `${directory}/${name}`,
      fullPath: path.join(dir, name),
    }));
}

function readFiche(fullPath: string): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(fullPath, "utf-8"));
  } catch {
    return null;
  }
}

export function checkStrictModelKeys(
  datasetRoot: string,
  modelsRoot: string,
  kind: StrictModelKind,
  ceiling: number = STRICT_MODEL_DRIFT_CEILINGS[kind]
): ValidationResult {
  const { modelFile, nestedSection } = STRICT_MODEL_KINDS[kind];
  const model = readFiche(path.join(modelsRoot, modelFile));
  if (!model) {
    return {
      ok: false,
      errors: [`Strict model ${modelFile} not readable under ${modelsRoot}`],
      warnings: [],
    };
  }

  const ficheCountByFinding = new Map<string, number>();
  const unreadable: string[] = [];
  let count = 0;

  const compare = (section: string, modelPart: unknown, fichePart: unknown) => {
    const modelKeys = declaredKeys(modelPart);
    const ficheKeys = declaredKeys(fichePart);
    const findings = [
      ...[...modelKeys]
        .filter(
          (key) =>
            !ficheKeys.has(key) &&
            !(section === "content" && OPTIONAL_CONTENT_KEYS.has(key)) &&
            !(section === "top level" && OPTIONAL_TOP_LEVEL_KEYS.has(key))
        )
        .map((key) => `${section}: missing key "${key}"`),
      ...[...ficheKeys]
        .filter((key) => !modelKeys.has(key))
        .map((key) => `${section}: unexpected key "${key}"`),
    ];
    for (const finding of findings) {
      ficheCountByFinding.set(
        finding,
        (ficheCountByFinding.get(finding) ?? 0) + 1
      );
      count += 1;
    }
  };

  const modelContent = model.content as Record<string, unknown> | undefined;

  for (const { file, fullPath } of strictModelFiches(datasetRoot, kind)) {
    const fiche = readFiche(fullPath);
    if (!fiche) {
      unreadable.push(`${file}: could not parse JSON`);
      continue;
    }
    compare("top level", model, fiche);

    const content = fiche.content;
    if (typeof content !== "object" || content === null) continue;
    compare("content", modelContent, content);

    const nested = (content as Record<string, unknown>)[nestedSection];
    if (typeof nested !== "object" || nested === null) continue;
    compare(`content.${nestedSection}`, modelContent?.[nestedSection], nested);
  }

  if (unreadable.length > 0) {
    return { ok: false, errors: unreadable, warnings: [] };
  }
  if (count === ceiling) return { ok: true, errors: [], warnings: [] };

  if (count > ceiling) {
    return {
      ok: false,
      errors: [
        `${kind} strict-model drift rose to ${count} (ceiling ${ceiling}) — ` +
          `a fiche gained a key ${modelFile} does not declare, or lost one it ` +
          `does; conform the fiche, or amend the model deliberately`,
        ...[...ficheCountByFinding]
          .map(([finding, fiches]) => `${finding} in ${fiches} fiche(s)`)
          .sort(),
      ],
      warnings: [],
    };
  }

  return {
    ok: false,
    errors: [
      `${kind} strict-model drift fell to ${count} (ceiling ${ceiling}) — ` +
        `lower STRICT_MODEL_DRIFT_CEILINGS.${kind} to ${count} in the same change`,
    ],
    warnings: [],
  };
}

// ─── Search answer fields ────────────────────────────────────────────────────

const SEARCH_ANSWER_KEYS: ReadonlySet<string> = new Set(["lead", "followUp"]);

function searchAnswerSentenceErrors(
  where: string,
  field: "lead" | "followUp",
  value: unknown
): string[] {
  const label = `${where}.searchAnswer.${field}`;
  if (typeof value !== "string" || value.trim() === "") {
    return [`REQ-178: ${label} must be a non-empty string (empty)`];
  }
  const maxLength =
    field === "lead"
      ? SEARCH_ANSWER_LEAD_MAX_LENGTH
      : SEARCH_ANSWER_FOLLOW_UP_MAX_LENGTH;
  const messages: Record<SearchAnswerSentenceProblem, string> = {
    "too-long": `is over ${maxLength} characters`,
    "not-a-question": `must be a question ending with "?"`,
    register:
      "breaks the reader-facing register (internal identifier, path or curation vocabulary)",
    "scholarly-word": "uses a scholarly word the result page never shows",
  };
  return searchAnswerSentenceProblems(field, value).map(
    (problem) => `REQ-178: ${label} ${messages[problem]}`
  );
}

function speakerEstimateErrors(where: string, block: unknown): string[] {
  const rows = (block as { byCountry?: unknown } | null)?.byCountry;
  if (!Array.isArray(rows) || rows.length === 0) {
    return [`REQ-178: ${where}.speakers.byCountry must be a non-empty array`];
  }
  const errors: string[] = [];
  const seen = new Set<string>();
  rows.forEach((raw, index) => {
    const row = (raw ?? {}) as Record<string, unknown>;
    const at = `${where}.speakers.byCountry[${index}]`;
    const country = row.country;
    if (
      typeof country !== "string" ||
      !(
        AFRICAN_REFERENCE_COUNTRY_CODES.has(country) ||
        OFF_MAP_COUNTRIES.has(country)
      )
    ) {
      errors.push(
        `REQ-178: ${at}.country "${String(country)}" is not a known ISO 3166-1 alpha-3 code`
      );
    } else if (seen.has(country)) {
      errors.push(`REQ-178: ${at}.country "${country}" is declared twice`);
    } else {
      seen.add(country);
    }
    if (
      typeof row.speakers !== "number" ||
      !Number.isFinite(row.speakers) ||
      row.speakers <= 0
    ) {
      errors.push(
        `REQ-178: ${at}.speakers must be a positive number of people`
      );
    }
    const source = (row.source ?? {}) as Record<string, unknown>;
    if (typeof source.title !== "string" || source.title.trim() === "") {
      errors.push(`REQ-178: ${at}.source.title is required`);
    }
    if (!SOURCE_STANDINGS.has(String(source.tier))) {
      errors.push(
        `REQ-178: ${at}.source.tier must be official, referenced, unverified or needs_review`
      );
    }
    // Title and notes reach the reader verbatim, like any other source.
    for (const field of ["title", "notes"] as const) {
      const text = source[field];
      if (typeof text === "string" && violatesReaderRegister(text)) {
        errors.push(
          `REQ-178: ${at}.source.${field} breaks the reader-facing register`
        );
      }
    }
  });
  return errors;
}

function listJsonFiles(
  datasetRoot: string,
  directory: string
): Array<{ file: string; fullPath: string }> {
  const dir = path.join(datasetRoot, directory);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json") && !name.startsWith("_"))
    .sort()
    .map((name) => ({
      file: `${directory}/${name}`,
      fullPath: path.join(dir, name),
    }));
}

/**
 * REQ-178 – The two optional sentences a fiche may write for the result page
 * (`searchAnswer.lead`, `searchAnswer.followUp`) and the declared speaker
 * estimates of languages and families (`speakers.byCountry`), plus the
 * boolean a language sets when the origin of its name is debated.
 *
 * Both are published to the reader as written, so they obey the register that
 * `gaps[].reason` and `sources[].notes` obey. Absent fields pass: the page
 * falls back to a sentence template, and a fiche is never required to write
 * one. Patronymes carry no `content` block, so theirs sits at the top level.
 */
export function checkSearchAnswerFields(datasetRoot: string): ValidationResult {
  const errors: string[] = [];

  const sections: Array<{
    files: Array<{ file: string; fullPath: string }>;
    carriesSpeakers: boolean;
    carriesOriginDebated: boolean;
    inContent: boolean;
  }> = [
    {
      files: collectPplFiles(datasetRoot).map(
        ({ flgFolder, file, fullPath }) => ({
          file: `peuples/${flgFolder}/${file}`,
          fullPath,
        })
      ),
      carriesSpeakers: false,
      carriesOriginDebated: false,
      inContent: true,
    },
    {
      files: listJsonFiles(datasetRoot, "pays"),
      carriesSpeakers: false,
      carriesOriginDebated: false,
      inContent: true,
    },
    {
      files: collectLanguageFiles(datasetRoot).map(({ file, fullPath }) => ({
        file: `langues/${file}`,
        fullPath,
      })),
      carriesSpeakers: true,
      carriesOriginDebated: true,
      inContent: true,
    },
    {
      files: collectFlgFiles(datasetRoot).map(({ file, fullPath }) => ({
        file: `famille_linguistique/${file}`,
        fullPath,
      })),
      carriesSpeakers: true,
      carriesOriginDebated: false,
      inContent: true,
    },
    {
      files: listJsonFiles(datasetRoot, "patronymes"),
      carriesSpeakers: false,
      carriesOriginDebated: false,
      inContent: false,
    },
  ];

  for (const {
    files,
    carriesSpeakers,
    carriesOriginDebated,
    inContent,
  } of sections) {
    for (const { file, fullPath } of files) {
      const fiche = readFiche(fullPath);
      if (!fiche) continue;
      const holder = (inContent ? (fiche.content ?? {}) : fiche) as Record<
        string,
        unknown
      >;
      const where = `${file}: ${inContent ? "content" : "root"}`;

      const block = holder.searchAnswer;
      if (block !== undefined) {
        if (
          typeof block !== "object" ||
          block === null ||
          Array.isArray(block)
        ) {
          errors.push(`REQ-178: ${where}.searchAnswer must be an object`);
        } else {
          for (const key of Object.keys(block)) {
            if (!SEARCH_ANSWER_KEYS.has(key)) {
              errors.push(
                `REQ-178: ${where}.searchAnswer has unexpected key "${key}"`
              );
            }
          }
          for (const field of ["lead", "followUp"] as const) {
            if (field in block) {
              errors.push(
                ...searchAnswerSentenceErrors(
                  where,
                  field,
                  (block as Record<string, unknown>)[field]
                )
              );
            }
          }
        }
      }

      if (holder.originDebated !== undefined) {
        if (!carriesOriginDebated) {
          errors.push(
            `REQ-178: ${where}.originDebated is not allowed: only languages declare it here (name records carry their own)`
          );
        } else if (typeof holder.originDebated !== "boolean") {
          errors.push(`REQ-178: ${where}.originDebated must be a boolean`);
        }
      }

      if (holder.speakers !== undefined) {
        errors.push(
          ...(carriesSpeakers
            ? speakerEstimateErrors(where, holder.speakers)
            : [
                `REQ-178: ${where}.speakers is not allowed: only languages and language families carry speaker estimates`,
              ])
        );
      }
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

interface RecordedNameForm {
  nameText?: unknown;
  selfGiven?: unknown;
  usedIn?: unknown;
}

/**
 * REQ-178 – A people fiche whose history records a French form is not filed
 * under a form recorded for English and not for French.
 *
 * `nameMain` is what every label prints: the result-page title, the fiche
 * link, the breadcrumb, the country and family lists. PPL_FULA was filed as
 * « Fula (Fulbe / Peul) » while its own history gives Peul as the French
 * form, so a French reader who searched « peul » was answered in English.
 * The lead form is the text before the first « ( » or « / ». A fiche whose
 * history records no French form has nothing better to be filed under, and a
 * fiche filed under the name the people gives itself is never refused.
 */
export function checkPeopleFiledNameLanguage(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];

  for (const { flgFolder, file, fullPath } of collectPplFiles(datasetRoot)) {
    const fiche = readFiche(fullPath);
    const names = (fiche?.nameHistory as { names?: unknown } | undefined)
      ?.names;
    if (typeof fiche?.nameMain !== "string" || !Array.isArray(names)) continue;

    const outsideForms = (names as RecordedNameForm[]).filter(
      (
        name
      ): name is { nameText: string; selfGiven: false; usedIn: string[] } =>
        name?.selfGiven === false &&
        typeof name.nameText === "string" &&
        Array.isArray(name.usedIn)
    );
    const frenchForms = outsideForms.filter((name) =>
      name.usedIn.includes("fra")
    );
    if (frenchForms.length === 0) continue;

    const leadForm = fiche.nameMain.split(/[(/]/)[0].trim();
    const filedInEnglish = outsideForms.some(
      (name) =>
        name.nameText === leadForm &&
        name.usedIn.includes("eng") &&
        !name.usedIn.includes("fra")
    );
    if (filedInEnglish) {
      errors.push(
        `REQ-178: peuples/${flgFolder}/${file}: ${String(fiche.id)} is filed under "${fiche.nameMain}", led by ${leadForm}, a form its nameHistory records for English and not French; it records the French form ${frenchForms.map((name) => name.nameText).join(", ")}`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}
// Both lists a country fiche uses to name its peoples carry the same
// `peopleId` and `languageFamily` pair.
const COUNTRY_PEOPLE_LISTS: ReadonlyArray<{
  fieldPath: string;
  read: (content: Record<string, unknown>) => unknown;
}> = [
  { fieldPath: "content.majorPeoples", read: (c) => c.majorPeoples },
  {
    fieldPath: "content.demographics.peoples",
    read: (c) =>
      (c.demographics as Record<string, unknown> | undefined)?.peoples,
  },
];

function countryPeopleEntries(
  country: Record<string, unknown>
): Array<{ fieldPath: string; entry: Record<string, unknown> }> {
  const content = (country.content ?? {}) as Record<string, unknown>;
  return COUNTRY_PEOPLE_LISTS.flatMap(({ fieldPath, read }) => {
    const list = read(content);
    if (!Array.isArray(list)) return [];
    return list.flatMap((entry, index) =>
      typeof entry === "object" && entry !== null
        ? [{ fieldPath: `${fieldPath}[${index}]`, entry }]
        : []
    );
  });
}

/**
 * A family a country names for one of its peoples must have a fiche. Two such
 * ids were misspelled for a year (FLG_SAHARIENNE, FLG_NILOSAHARIEN) and nothing
 * noticed, because no check read `languageFamily` on a country. A null family
 * is a declared absence, not a broken link.
 */
export function checkCountryFamilyReferences(
  datasetRoot: string
): ValidationResult {
  const errors: string[] = [];
  const flgIds = loadFlgIds(datasetRoot);

  for (const { file, fullPath } of strictModelFiches(datasetRoot, "pays")) {
    const country = readFiche(fullPath);
    if (!country) continue;
    for (const { fieldPath, entry } of countryPeopleEntries(country)) {
      const family = entry.languageFamily;
      if (typeof family !== "string" || flgIds.has(family)) continue;
      errors.push(
        `${file}: ${fieldPath}.languageFamily names ${family} (${entry.peopleId}), ` +
          `which has no fiche under famille_linguistique/`
      );
    }
  }

  return { ok: errors.length === 0, errors, warnings: [] };
}

/**
 * Country/people pairs where the country lists a people whose
 * `currentCountries` omits that country, measured 2026-09-14.
 *
 * Which side is right is editorial judgement (a diaspora listing, a merged id,
 * a stale country list), so the pairs are held, not fixed. Counted once per
 * pair however many of the country's lists name the people. Two-way ratchet:
 * above it a new mismatch appeared; below it the constant must follow.
 */
// 8 -> 7 on 2026-10-11: GHA listed PPL_GURMA, whose currentCountries omitted
// Ghana; the fiche was folded into PPL_GOURMANTCHE, which counts Ghana.
// 7 -> 6 on 2026-10-11: COG listed PPL_SANGO, whose currentCountries omitted
// Congo; the fiche was folded into PPL_SANGO_SCT, which counts it.
// 6 -> 5 on 2026-11-03: ETH listed PPL_TIGRE (the Tigre of Eritrea) for the
// Tigray people; the entry now points at PPL_TIGRAY, which counts Ethiopia.
// 5 -> 4 on 2026-11-08: ZAF listed PPL_NDEBELE, the Ndebele of Zimbabwe; it
// now lists PPL_NDEBELE_SA, the South African Ndebele, which counts ZAF.
export const COUNTRY_PEOPLE_MEMBERSHIP_CEILING = 4;

export function checkCountryPeopleMembership(
  datasetRoot: string,
  ceiling: number = COUNTRY_PEOPLE_MEMBERSHIP_CEILING
): ValidationResult {
  const currentCountriesByPeople = new Map<string, string[]>();
  for (const { file, fullPath } of collectPplFiles(datasetRoot)) {
    const people = readFiche(fullPath);
    if (people && Array.isArray(people.currentCountries)) {
      currentCountriesByPeople.set(
        path.basename(file, ".json"),
        people.currentCountries as string[]
      );
    }
  }

  const mismatches = new Set<string>();
  for (const { file, fullPath } of strictModelFiches(datasetRoot, "pays")) {
    const country = readFiche(fullPath);
    if (!country) continue;
    const iso =
      typeof country.id === "string"
        ? country.id
        : path.basename(file, ".json");
    for (const { entry } of countryPeopleEntries(country)) {
      const peopleId = entry.peopleId;
      if (typeof peopleId !== "string") continue;
      const currentCountries = currentCountriesByPeople.get(peopleId);
      if (!currentCountries || currentCountries.includes(iso)) continue;
      mismatches.add(
        `${file} lists ${peopleId}, whose currentCountries ` +
          `(${currentCountries.join(", ")}) omits ${iso}`
      );
    }
  }

  const count = mismatches.size;
  if (count === ceiling) return { ok: true, errors: [], warnings: [] };

  if (count > ceiling) {
    return {
      ok: false,
      errors: [
        `Country/people membership mismatches rose to ${count} (ceiling ${ceiling}) — ` +
          `a country lists a people whose currentCountries omits it; add the ` +
          `country to the people fiche or remove the people from the country`,
        ...[...mismatches].sort(),
      ],
      warnings: [],
    };
  }

  return {
    ok: false,
    errors: [
      `Country/people membership mismatches fell to ${count} (ceiling ${ceiling}) — ` +
        `lower COUNTRY_PEOPLE_MEMBERSHIP_CEILING to ${count} in the same change`,
    ],
    warnings: [],
  };
}

// ─── Run summary ─────────────────────────────────────────────────────────────

/**
 * Checks whose findings are reported without failing the build.
 *
 * FR52-coverage stays advisory while the people-to-language linkage backlog is
 * burned down (FLG_NIGERCONGO 0/179 linked). Softening a check is a
 * deliberate, visible decision, not a flag buried in a registration. The FR28
 * bands and the source-standing rules are not listed here: since DEC-055 they
 * emit warnings themselves, next to findings in the same check that still fail.
 *
 * FR27-references is not listed: an id that names no fiche and has no retired
 * successor is a hard error, so a merge or rename cannot leave a link behind.
 * FR28-declared is not listed either — it emits a warning for a country that
 * declares no ethnic split and has no failing branch to soften.
 */
export const SOFT_CHECK_NAMES: ReadonlySet<string> = new Set([
  "FR52-coverage People-to-language coverage",
]);

export interface IntegrityCheck {
  name: string;
  result: ValidationResult;
}

export interface ValidationReportEntry {
  kind: "legacy" | "integrity";
  name: string;
  ok: boolean;
  soft: boolean;
  errors: string[];
  warnings: string[];
  details?: string[];
}

export interface ValidationSummary {
  checksRun: number;
  checksPassed: number;
  warningCount: number;
  errorCount: number;
  failed: boolean;
  checks: ValidationReportEntry[];
}

/**
 * Folds the legacy per-category results and the FR26–FR52 integrity checks into
 * one entry list, then counts it.
 *
 * The two families report in different shapes and the summary used to count
 * only the first, so a run executing 34 integrity checks and emitting thousands
 * of warnings still printed "Succès: 6 · Avertissements: 0" and persisted only
 * the legacy six — an operator reading either saw a clean corpus.
 *
 * A soft check's findings are counted as warnings and never fail the run; an
 * enforced check's findings are errors and do.
 */
export function summarizeValidationRun(
  legacyResults: LegacyValidationResult[],
  integrityChecks: IntegrityCheck[]
): ValidationSummary {
  const checks: ValidationReportEntry[] = [];

  for (const result of legacyResults) {
    checks.push({
      kind: "legacy",
      name: result.category,
      ok: result.status === "success",
      soft: false,
      errors: result.status === "error" ? [result.message] : [],
      warnings: result.status === "warning" ? [result.message] : [],
      details: result.details,
    });
  }

  for (const { name, result } of integrityChecks) {
    const soft = SOFT_CHECK_NAMES.has(name);
    checks.push({
      kind: "integrity",
      name,
      ok: result.ok,
      soft,
      errors: soft ? [] : result.errors,
      warnings: soft ? [...result.warnings, ...result.errors] : result.warnings,
    });
  }

  return {
    checksRun: checks.length,
    checksPassed: checks.filter((c) => c.ok).length,
    warningCount: checks.reduce((n, c) => n + c.warnings.length, 0),
    errorCount: checks.reduce((n, c) => n + c.errors.length, 0),
    failed: checks.some((c) => !c.ok && !c.soft),
    checks,
  };
}

// ─── main() ──────────────────────────────────────────────────────────────────

async function main() {
  console.log("🔍 Validation des données AFRIK - Étape 6\n");
  console.log("=".repeat(60));

  const allLegacyResults: LegacyValidationResult[] = [];

  // Exécuter toutes les validations legacy
  console.log("\n1️⃣ Validation des IDs cohérents...");
  allLegacyResults.push(...validateIDs());

  console.log("2️⃣ Validation Langue → famille linguistique...");
  allLegacyResults.push(...validateLanguageFamily());

  console.log("3️⃣ Validation Peuple → pays...");
  allLegacyResults.push(...validatePeuplePays());

  console.log("4️⃣ Validation termes coloniaux contextualisés...");
  allLegacyResults.push(...validateColonialTerms());

  console.log("5️⃣ Validation sections TXT complètes...");
  allLegacyResults.push(...validateCompleteSections());

  console.log("6️⃣ Validation origines et appellations enrichies...");
  allLegacyResults.push(...validateEnrichedOrigins());

  // Afficher les résultats legacy
  console.log("\n" + "=".repeat(60));
  console.log("\n📊 RÉSULTATS DE LA VALIDATION\n");

  for (const result of allLegacyResults) {
    const icon =
      result.status === "success"
        ? "✅"
        : result.status === "warning"
          ? "⚠️"
          : "❌";
    console.log(`${icon} ${result.category}: ${result.message}`);

    if (
      result.details &&
      result.details.length > 0 &&
      result.details.length <= 10
    ) {
      result.details.forEach((detail) => console.log(`   - ${detail}`));
    } else if (result.details && result.details.length > 10) {
      console.log(
        `   ... (${result.details.length} détails, affichage limité)`
      );
    }
  }

  // ── New integrity checks (FR26-FR52) ──────────────────────────────────────
  console.log("\n" + "=".repeat(60));
  console.log("\n🔬 INTEGRITY CHECKS (FR26-FR52)\n");

  const datasetRoot = AFRIK_ROOT;
  // Which of these are advisory is declared once, in SOFT_CHECK_NAMES.
  const newChecks: IntegrityCheck[] = [];

  console.log("FR26 – FLG folder match...");
  newChecks.push({
    name: "FR26 FLG folder match",
    result: checkFlgFolderMatch(datasetRoot),
  });

  console.log("FR26 – People folder matches languageFamilyId...");
  newChecks.push({
    name: "FR26 People folder matches languageFamilyId",
    result: checkPeopleFolderMatchesFamily(datasetRoot),
  });

  console.log("FR27 – PPL duplicates...");
  newChecks.push({
    name: "FR27 PPL duplicates",
    result: checkPplDuplicates(datasetRoot),
  });

  console.log("FR27 – Retired identifiers ledger...");
  newChecks.push({
    name: "FR27 Retired identifiers",
    result: checkRetiredIdentifiers(datasetRoot),
  });

  console.log("FR27 – Retired patronymes ledger...");
  newChecks.push({
    name: "FR27 Retired patronymes",
    result: checkRetiredPatronymes(datasetRoot),
  });

  console.log("FR27 – People references resolve...");
  newChecks.push({
    name: "FR27-references People references resolve",
    result: checkPeopleReferencesResolve(datasetRoot),
  });

  console.log("REQ-178 – Search answer fields...");
  newChecks.push({
    name: "REQ-178 Search answer fields",
    result: checkSearchAnswerFields(datasetRoot),
  });

  console.log("REQ-178 – People filed under a French name...");
  newChecks.push({
    name: "REQ-178 People filed under a French name",
    result: checkPeopleFiledNameLanguage(datasetRoot),
  });

  console.log("REQ-148 – Kingdom time ranges...");
  newChecks.push({
    name: "REQ-148 Kingdom time ranges",
    result: checkKingdomTimeRange(datasetRoot),
  });

  console.log("ETNI-1391 – People-group consistency...");
  newChecks.push({
    name: "ETNI-1391 People-group consistency",
    result: checkPeopleGroupConsistency(datasetRoot),
  });

  console.log("ETNI-1414 – External identifier formats...");
  newChecks.push({
    name: "ETNI-1414 External identifier formats",
    result: checkExternalIdentifierFormats(datasetRoot),
  });

  console.log("FR28 – Population sums...");
  newChecks.push({
    name: "FR28 Population sums",
    result: checkPopulationSums(datasetRoot),
  });

  console.log("FR28-strict – Population sums (target 99–101%)...");
  newChecks.push({
    name: "FR28-strict Population sums (target 99–101%)",
    result: checkPopulationSumsStrict(datasetRoot),
  });

  console.log("FR28-declared – Population split declared...");
  newChecks.push({
    name: "FR28-declared Population split declared",
    result: checkPopulationSplitDeclared(datasetRoot),
  });

  console.log("FR29 – ISO validity...");
  newChecks.push({
    name: "FR29 ISO validity",
    result: checkIsoValidity(datasetRoot),
  });

  console.log("Country codes resolve to geometry or a declared off-map...");
  newChecks.push({
    name: "Country codes resolve",
    result: checkCountryCodesResolve(datasetRoot),
  });

  console.log(
    "FR90 – Family structural completeness (branches + distribution)..."
  );
  newChecks.push({
    name: "FR90 Family structural completeness",
    result: checkFamilyStructuralCompleteness(datasetRoot),
  });

  console.log("Source catalogue tiers...");
  newChecks.push({
    name: "Source catalogue tiers",
    result: checkAuthorizedSourceTiers(datasetRoot),
  });

  console.log("Source identity – one title, one locator...");
  newChecks.push({
    name: "Source identity",
    result: checkSourceIdentity(datasetRoot),
  });

  console.log("Retired CIA World Factbook URLs – descending ratchet...");
  newChecks.push({
    name: "Retired CIA World Factbook URLs",
    result: checkRetiredCiaFactbookUrls(datasetRoot),
  });

  console.log("FR52 – Classification-tree integrity...");
  newChecks.push({
    name: "FR52 Classification-tree integrity",
    result: checkTreeIntegrity(datasetRoot),
  });

  console.log("FR52-coverage – People-to-language coverage...");
  newChecks.push({
    name: "FR52-coverage People-to-language coverage",
    result: checkTreeCoverage(datasetRoot),
  });

  console.log("FR32 – population/percentageInCountry drift...");
  newChecks.push({
    name: "FR32 population/percentageInCountry drift",
    result: checkPopulationPercentageDrift(
      datasetRoot,
      path.join(PUBLIC_ROOT, "pays_demographie.csv")
    ),
  });

  console.log("FR33 – nameFr distinct from nameOfficial...");
  newChecks.push({
    name: "FR33 nameFr distinct from nameOfficial",
    result: checkCountryNameFrDistinctFromOfficial(datasetRoot),
  });

  console.log("Orphan fiches...");
  newChecks.push({
    name: "Orphan fiches",
    result: checkOrphanFiches(datasetRoot),
  });

  console.log("FR80 – Migration events...");
  newChecks.push({
    name: "FR80 Migration events",
    result: validateMigrationEvents(
      datasetRoot,
      path.join(PUBLIC_ROOT, "modele-migration.json")
    ),
  });

  console.log(
    "CR3 – Colonial-event imposed_name → nameHistory imposed name..."
  );
  newChecks.push({
    name: "CR3 Colonial-event imposed_name reference",
    result: checkColonialEventCr3(datasetRoot),
  });

  console.log("CR4 – Colonial-event sources...");
  newChecks.push({
    name: "CR4 Colonial-event source gate",
    result: checkColonialEventCr4(datasetRoot),
  });

  console.log("CR5 – Colonial-event structural completeness...");
  newChecks.push({
    name: "CR5 Colonial-event structural completeness",
    result: checkColonialEventCr5(datasetRoot),
  });

  console.log("REL-1/3/4/7 – Relation model...");
  newChecks.push({
    name: "REL-1/3/4/7 Relation model",
    result: checkRelationModel(datasetRoot),
  });

  console.log("REL-2 – Relation PPL references...");
  newChecks.push({
    name: "REL-2 Relation PPL references",
    result: checkRelationReferences(datasetRoot),
  });

  console.log("REL-5 – Relation sources...");
  newChecks.push({
    name: "REL-5 Relation sources",
    result: checkRelationSources(datasetRoot),
  });

  console.log("REL-1/REL-6 – Relation duplicates + overlap...");
  newChecks.push({
    name: "REL-1/REL-6 Relation duplicates",
    result: checkRelationDuplicates(datasetRoot),
  });

  console.log(
    "REQ-133/REQ-134 – Per-name PAT_* fiche model (strict shape + DEC-040)..."
  );
  newChecks.push({
    name: "REQ-133/REQ-134 Patronyme fiche model",
    result: checkPatronymeFicheModel(datasetRoot),
  });

  console.log(
    "REQ-114 - Dossier fiche model (strict shape + both readings per chapter)..."
  );
  newChecks.push({
    name: "REQ-114 Dossier fiche model",
    result: checkDossierFicheModel(datasetRoot),
  });

  console.log("REQ-193 - Place fiche model (strict shape + links resolve)...");
  newChecks.push({
    name: "REQ-193 Place fiche model",
    result: checkPlaceFicheModel(datasetRoot),
  });

  console.log("REQ-196 - Word fiche model (strict shape + links resolve)...");
  newChecks.push({
    name: "REQ-196 Word fiche model",
    result: checkWordFicheModel(datasetRoot),
  });

  console.log(
    "REQ-196 - Shared nameHistory block (one schema, every fiche)..."
  );
  newChecks.push({
    name: "REQ-196 nameHistory block",
    result: checkNameHistoryBlocks(datasetRoot),
  });

  console.log("REQ-220 - A stable accountId on every nameHistory account...");
  newChecks.push({
    name: "REQ-220 nameHistory account ids",
    result: checkAccountIds(datasetRoot),
  });

  console.log("REQ-178 - One-name appellation fields...");
  newChecks.push({
    name: "REQ-178 single-name appellations",
    result: checkSingleNameAppellations(datasetRoot),
  });

  console.log("REQ-178 - French accents in fiche prose (backlog ratchet)...");
  newChecks.push({
    name: "REQ-178 French accents in fiche prose",
    result: checkUnaccentedFrenchProse(datasetRoot),
  });

  console.log(
    "REQ-136 – Language model (ISO 639-3 + family + per-source tier)..."
  );
  newChecks.push({
    name: "REQ-136 Language model required fields",
    result: checkLanguageModel(datasetRoot),
  });

  console.log(
    "REQ-136 – Language strict schema (family-only fields rejected)..."
  );
  newChecks.push({
    name: "REQ-136 Language strict schema",
    result: checkLanguageStrictSchema(
      datasetRoot,
      path.join(PUBLIC_ROOT, "modele-langue.json")
    ),
  });

  for (const kind of Object.keys(
    STRICT_MODEL_DRIFT_CEILINGS
  ) as StrictModelKind[]) {
    console.log(`REQ-136 – ${kind} strict-model keys (two-way ratchet)...`);
    newChecks.push({
      name: `REQ-136 ${kind} strict-model keys`,
      result: checkStrictModelKeys(datasetRoot, PUBLIC_ROOT, kind),
    });
  }

  console.log("REQ-149 – Country family references resolve...");
  newChecks.push({
    name: "REQ-149 Country family references",
    result: checkCountryFamilyReferences(datasetRoot),
  });

  console.log("REQ-149 – Country/people membership (two-way ratchet)...");
  newChecks.push({
    name: "REQ-149 Country/people membership",
    result: checkCountryPeopleMembership(datasetRoot),
  });

  console.log(
    "FR111 – Historical-affiliation model (REQ-127: sourced and tiered, distinct from languageFamilyId)..."
  );
  newChecks.push({
    name: "FR111 Historical-affiliation model",
    result: checkHistoricalAffiliationModel(datasetRoot),
  });

  if (process.env.CHECK_SOURCE_URLS === "true") {
    console.log("FR30/31 – Source URL check (nightly)...");
    newChecks.push({
      name: "FR30/31 Source URLs",
      result: await checkSourceUrls(datasetRoot),
    });
  }

  const summary = summarizeValidationRun(allLegacyResults, newChecks);

  for (const check of summary.checks) {
    if (check.kind !== "integrity") continue;
    const icon = check.ok ? "✅" : check.soft ? "⚠️ " : "❌";
    console.log(
      `${icon} ${check.name}${!check.ok && check.soft ? " (soft)" : ""}`
    );
    check.errors.forEach((e) => console.log(`   ❌ ${e}`));
    check.warnings.forEach((w) => console.log(`   ⚠️  ${w}`));
  }

  console.log("\n" + "=".repeat(60));
  console.log(`\n📈 RÉSUMÉ:`);
  console.log(
    `   ✅ Succès: ${summary.checksPassed}/${summary.checksRun} contrôles`
  );
  console.log(`   ⚠️  Avertissements: ${summary.warningCount}`);
  console.log(`   ❌ Erreurs: ${summary.errorCount}`);

  // Générer un rapport JSON
  const reportPath = path.join(
    __dirname,
    "../dataset/source/afrik/logs/validation_report.json"
  );
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));
  console.log(`\n📄 Rapport détaillé sauvegardé: ${reportPath}`);

  // Mettre à jour le workflow_status.csv (si présent)
  const workflowStatusPath = path.join(PUBLIC_ROOT, "workflow_status.csv");
  if (fs.existsSync(workflowStatusPath)) {
    const workflowContent = fs.readFileSync(workflowStatusPath, "utf-8");
    const updatedContent = workflowContent.replace(
      /validation,pending/g,
      `validation,${summary.errorCount === 0 ? "done" : "in_progress"}`
    );
    fs.writeFileSync(workflowStatusPath, updatedContent);
    console.log("✅ workflow_status.csv mis à jour");
  }

  process.exit(summary.failed ? 1 : 0);
}

// ESM-compatible direct invocation guard: true when run via tsx/node, false when imported by tests
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main();
}
