import { DOSSIER_VERTICALS } from "@/lib/afrik/parsers/dossierTypes";
import swaggerJsdoc from "swagger-jsdoc";

import { OPENAPI_V2_TAGS } from "@/lib/api/openapiV2Tags";
import { PRODUCT_NAME } from "@/lib/brand";
import { resolveSiteUrl } from "@/lib/siteUrl";
import { SOURCE_KINDS, SOURCE_TIERS } from "@/types/sources";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.1.0",
    info: {
      title: `${PRODUCT_NAME} API v2 - AFRIK`,
      version: "2.3.0",
      description:
        "API publique v2 basée sur la méthodologie AFRIK. Identifiants stables (FLG_*, PPL_*, codes ISO 3166-1 alpha-3) et format de réponse standardisé avec pagination. Cette API fournit un accès structuré aux données ethnographiques et linguistiques de l'Afrique.\n\n" +
        "## Authentication and rate limits\n\n" +
        "No key is required. A request without an `Authorization` header is served on the **anonymous** tier, metered at 60 requests per minute per client IP.\n\n" +
        "An API key passed as `Authorization: Bearer <key>` selects a larger quota: `public` keys 600 requests per minute, `partner` keys 6,000, `admin` keys unmetered. A key that is present but unknown, revoked or expired is refused with `401 invalid_api_key` rather than served anonymously, so a broken integration fails loudly instead of silently dropping to the anonymous quota.\n\n" +
        "Metered responses carry `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`; an exhausted quota answers `429` with `Retry-After`. The figures above are the deployment defaults. The `/api/v2/keys` self-service endpoints are the exception to all of this: they authenticate a signed-in contributor's session instead.\n\n" +
        "## Response envelope\n\n" +
        "Every `/api/v2/*` response uses the Module #0 envelope: `{ data, meta: { license, attribution, pagination?, confidence?, pinned_url?, translation? }, errors }`. License and attribution are always present (AR8); `errors` is empty on success and populated on non-2xx responses. List endpoints place their pagination values under `meta.pagination`.\n\n" +
        "## French only (breaking)\n\n" +
        "The site publishes French alone, so the locale parameters that selected English are narrowed to `fr`: `lang` on `GET /api/v2/search` and `GET /api/v2/search/companions`, and `language` in the `POST /api/v2/flags` body. `lang=en` is now refused with 400 on the two searches; an unknown flag `language` still fails closed to French. Search no longer matches English names; the `nameEn` / `languageFamilyNameEn` fields keep their shape and still carry the value in the record. `contentLanguage` in companion payloads is always `fr`.\n\n" +
        "## 2.3.0 — translated records (additive)\n\n" +
        "The five single-entity endpoints accept `?lang=fr|en`. `fr` is the authored language and the default; `en` overlays the translation record when one exists and declares how it was produced in `meta.translation` — `human`, `machine_reviewed` or `machine` — with `stale: true` when the French moved on a field the reader is shown since it was translated. Fields whose subject is a word are withheld at `machine` provenance and served in French until a human has reviewed them (REQ-142, REQ-143). Lists, facets and search stay authored-French. Retired since: the data is no longer translated, `?lang` is ignored and every record is served as authored.\n\n" +
        "## 2.1.0 — one source-tier vocabulary (breaking)\n\n" +
        'Source authority is now one three-value scale — `official` | `referenced` | `unverified` — spoken identically by the database, the payloads and the UI. Provenance stays on the separate `source_kind` axis, so AI-generated text is `tier: "unverified"` + `source_kind: "ai_generated"` rather than a tier of its own.\n\n' +
        "Removed, all superseded by `tier`:\n\n" +
        "- the numeric evidence-tier property on `Source`, `ReferenceSource` and `ReferenceCreateInput` (a `1 | 2 | null` scale that could not express an unverified source);\n" +
        "- the legacy `Source.type` enum, which read a column dropped in migration 015 and was therefore always `null`;\n" +
        "- the two catalogue gating properties on `Source.policy`, which decided whether a citation could be published at all. Under the source doctrine no citation is refused, so `Source.policy.tier` carries the signal instead.",
      contact: {
        name: PRODUCT_NAME,
        url: "https://github.com/big-emotion/ethniafrica",
      },
    },
    servers: [
      {
        // A Vercel preview names its own URL; everywhere else the configured
        // site URL, with the resolver deciding what an unset one means.
        url:
          process.env.VERCEL_URL && !process.env.NEXT_PUBLIC_SITE_URL
            ? `https://${process.env.VERCEL_URL}`
            : resolveSiteUrl(),
        description: process.env.VERCEL_URL
          ? "Serveur de production"
          : "Serveur de développement",
      },
    ],
    tags: OPENAPI_V2_TAGS,
    paths: {
      "/api/v2/names/suggest": {
        get: {
          summary: "Suggest names by prefix",
          description:
            "Returns alphabetically ordered name forms across peoples, countries, language families, languages, family names and places. A suggestion links to its name-answer page when it has an address, and otherwise starts a search for that form.",
          tags: ["API v2 - Names"],
          parameters: [
            {
              in: "query",
              name: "q",
              required: true,
              schema: { type: "string", minLength: 2, maxLength: 100 },
              description:
                "Name prefix; accents and case do not affect matching.",
              example: "pe",
            },
            {
              in: "query",
              name: "limit",
              required: false,
              schema: { type: "integer", minimum: 1, maximum: 20, default: 8 },
              description: "Maximum number of suggestions.",
            },
          ],
          responses: {
            200: {
              description: "Matching name suggestions.",
              headers: {
                "Cache-Control": {
                  schema: {
                    type: "string",
                    example: "s-maxage=3600",
                  },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["data", "meta", "errors"],
                    properties: {
                      data: {
                        type: "object",
                        required: ["query", "suggestions"],
                        properties: {
                          query: { type: "string" },
                          suggestions: {
                            type: "array",
                            items: {
                              type: "object",
                              required: ["form", "type", "id", "note", "href"],
                              properties: {
                                form: { type: "string" },
                                type: {
                                  type: "string",
                                  enum: [
                                    "people",
                                    "country",
                                    "family",
                                    "language",
                                    "patronyme",
                                    "place",
                                  ],
                                },
                                id: { type: "string" },
                                note: { type: ["string", "null"] },
                                href: { type: "string" },
                              },
                            },
                          },
                        },
                      },
                      meta: { type: "object" },
                      errors: { type: "array", items: { type: "object" } },
                    },
                  },
                },
              },
            },
            400: {
              description: "The prefix or limit is invalid.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            500: {
              description: "The suggestions could not be loaded.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
          },
        },
      },
      "/api/v2/reference-library": {
        get: {
          summary: "Search structured references",
          description:
            "Searches the reference library. Reserved to moderators, like every reference-library operation: a signed-in session whose address is not on the moderator allowlist is refused with 403. The result is mutable and is never cached.",
          tags: ["API v2 - Reference Library"],
          security: [{ SupabaseJwtAuth: [] }],
          parameters: [
            {
              in: "query",
              name: "q",
              required: true,
              schema: { type: "string", minLength: 1, maxLength: 200 },
              description: "Reference search term.",
              example: "Ethnologue",
            },
            {
              in: "query",
              name: "limit",
              required: false,
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
              description: "Maximum number of matching references to return.",
            },
          ],
          responses: {
            200: {
              description: "Matching references.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/ReferenceSearchResponse",
                  },
                },
              },
            },
            400: {
              description: "Invalid search query.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            401: {
              description: "Missing or invalid Supabase access token.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            403: {
              description:
                "The session's address is not on the moderator allowlist.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            500: {
              description: "Internal server error.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
          },
        },
        post: {
          summary: "Create or resolve a structured reference",
          description:
            "Creates a structured reference or returns an existing matching entry. Reserved to moderators: a signed-in session whose address is not on the moderator allowlist is refused with 403. The result is mutable and is never cached.",
          tags: ["API v2 - Reference Library"],
          security: [{ SupabaseJwtAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/ReferenceCreateInput",
                },
              },
            },
          },
          responses: {
            200: {
              description: "Existing matching reference returned.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/ReferenceCreateResponse",
                  },
                },
              },
            },
            201: {
              description: "Reference created.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/ReferenceCreateResponse",
                  },
                },
              },
            },
            400: {
              description: "Invalid request body.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            401: {
              description: "Missing or invalid Supabase access token.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            403: {
              description:
                "Signed-in session whose address is not on the moderator allowlist.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            500: {
              description: "Internal server error.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
          },
        },
      },
      "/api/v2/reference-library/assertions": {
        post: {
          summary: "Link a reference to an assertion",
          description:
            "Creates a structured locator linking a library reference to an assertion. Reserved to moderators: a signed-in session whose address is not on the moderator allowlist is refused with 403. The result is mutable and is never cached.",
          tags: ["API v2 - Reference Library"],
          security: [{ SupabaseJwtAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/AssertionReferenceCreateInput",
                },
              },
            },
          },
          responses: {
            201: {
              description: "Assertion-reference link created.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/AssertionReferenceCreateResponse",
                  },
                },
              },
            },
            400: {
              description: "Invalid request body.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            401: {
              description: "Missing or invalid Supabase access token.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            403: {
              description:
                "Signed-in session whose address is not on the moderator allowlist.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            500: {
              description: "Internal server error.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
          },
        },
      },
      "/api/v2/reference-library/assets": {
        post: {
          summary: "Upload a private reference working asset",
          description:
            "Stores a private scan or OCR working asset. Reserved to moderators: a signed-in session whose address is not on the moderator allowlist is refused with 403. The upload is never cached. The response contains metadata only: it omits binary content, storage bucket identifiers, and object or location paths, and it does not grant retrieval access.",
          tags: ["API v2 - Reference Library"],
          security: [{ SupabaseJwtAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  $ref: "#/components/schemas/ReferenceWorkingAssetCreateInput",
                },
              },
            },
          },
          responses: {
            201: {
              description:
                "Private asset metadata created; binary content and storage locations are intentionally omitted.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/PrivateReferenceWorkingAssetResponse",
                  },
                },
              },
            },
            400: {
              description: "Invalid multipart form data.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            401: {
              description: "Missing or invalid Supabase access token.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            403: {
              description:
                "Signed-in session whose address is not on the moderator allowlist.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
            500: {
              description: "Internal server error.",
              headers: {
                "Cache-Control": {
                  schema: { type: "string", example: "no-store" },
                },
              },
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/ApiErrorEnvelope" },
                },
              },
            },
          },
        },
      },
    },
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "API Key",
          description:
            "Optional. API key issued via /api/v2/keys/issue (public tier) or the admin UI (partner/admin tiers). Omit it to use the anonymous tier (60 requests per minute per client IP); pass it as Authorization: Bearer <key> to use its own tier's quota. A present but invalid key is refused with 401.",
        },
        SupabaseJwtAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description:
            "Supabase access token for a signed-in session. Pass as Authorization: Bearer <JWT>. A session alone does not open moderator operations: reference-library writes and report transitions also require the address to be on the moderator allowlist.",
        },
        ReaderSessionCookie: {
          type: "apiKey",
          in: "cookie",
          name: "sb-auth-token",
          description:
            "The signed-in reader's Supabase session, as the cookies the confirmation page sets once the reader follows their e-mailed link. The real name is `sb-<project-ref>-auth-token`, possibly split into numbered chunks. Sent by the browser on same-site requests only: the cookies are SameSite=Lax and the API never allows credentials cross-origin. Never pass it as a bearer: on /api/v2 a bearer is read as an API key.",
        },
      },
      schemas: {
        PaginationMeta: {
          type: "object",
          properties: {
            total: {
              type: "number",
              example: 100,
            },
            page: {
              type: "number",
              example: 1,
            },
            perPage: {
              type: "number",
              example: 20,
            },
            totalPages: {
              type: "number",
              example: 5,
            },
            unclassifiedPeoplesCount: {
              type: "number",
              description:
                "Peoples not reachable through any returnable family, surfaced instead of silently omitted (REQ-108). Only populated on the language-families list.",
              example: 64,
            },
          },
        },
        ApiResponseV2: {
          type: "object",
          properties: {
            data: {
              type: "object",
              description: "Données de la réponse",
            },
            meta: {
              $ref: "#/components/schemas/PaginationMeta",
            },
          },
        },
        SearchResult: {
          type: "object",
          properties: {
            type: {
              type: "string",
              enum: ["country", "people", "language", "languageFamily"],
              example: "people",
            },
            id: {
              type: "string",
              example: "PPL_SHONA",
            },
            name: {
              type: "string",
              example: "Shona",
            },
            snippet: {
              type: "string",
              example: "Extrait du contenu...",
            },
            relevance: {
              type: "number",
              example: 0.95,
            },
          },
        },
        SearchNamingFormV2: {
          type: "object",
          description:
            "One legacy-compatible name form. A qualifier is returned only when the name history records one; it is never parsed from the form.",
          properties: {
            form: { type: "string", example: "Peul" },
            qualifier: { type: "string" },
            attestedIn: {
              type: "array",
              items: { type: "string" },
              description:
                "Country identifiers where this form is attested, when the name record carries them.",
            },
          },
          required: ["form"],
        },
        SearchNamingEraV2: {
          type: "object",
          properties: {
            era: {
              type: "string",
              enum: [
                "formerNames",
                "antiquity",
                "middleAges",
                "precolonial",
                "colonization",
                "contemporary",
              ],
            },
            text: { type: "string" },
          },
          required: ["era", "text"],
        },
        SearchNamingOriginFactV2: {
          type: "object",
          description:
            "Structured origin facts retained only when safe for the reader-facing search surface.",
          properties: {
            languageCode: { type: "string" },
            meaning: { type: "string" },
            imposedBy: { type: "string" },
            period: { type: "string" },
          },
        },
        SearchNamingEvidenceSourceV2: {
          type: "object",
          description:
            "A hydrated source for a naming assertion. Source identifiers without these details are not exposed as evidence.",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            author: { type: "string" },
            year: { type: "integer" },
            page: { type: "string" },
            url: { type: "string", format: "uri" },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified", "needs_review"],
            },
            reviewedNarrative: { type: "boolean" },
            bibliographyNumber: { type: "integer" },
            brokenAt: { type: ["string", "null"], format: "date-time" },
            citation: { type: "string" },
          },
          required: ["id", "title", "tier"],
        },
        SearchNamingEvidenceAssertionV2: {
          type: "object",
          properties: {
            id: { type: "string" },
            statement: { type: "string" },
            position: { type: "string" },
            fieldPath: { type: "string" },
            confidenceScore: {
              type: "number",
              minimum: 0,
              maximum: 1,
              description:
                "Computed confidence when the entity class has a confidence record. Its absence means unmeasured, never zero.",
            },
            sourceCount: { type: "integer", minimum: 1 },
            lastHumanAuditAt: {
              type: ["string", "null"],
              format: "date-time",
            },
          },
          required: ["statement", "sourceCount", "lastHumanAuditAt"],
        },
        SearchNamingEvidenceV2: {
          type: "object",
          description:
            "Complete evidence for one naming assertion: the assertion and every resolved cited source travel together.",
          properties: {
            assertion: {
              $ref: "#/components/schemas/SearchNamingEvidenceAssertionV2",
            },
            sources: {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/components/schemas/SearchNamingEvidenceSourceV2",
              },
            },
            standing: {
              type: "string",
              enum: ["official", "referenced", "unverified", "needs_review"],
            },
          },
          required: ["assertion", "sources", "standing"],
        },
        SearchNamingPresentationFormV2: {
          type: "object",
          description:
            "One name form as the search feed can present it, without adding facts the name history does not record.",
          properties: {
            form: { type: "string" },
            selfGiven: {
              type: ["boolean", "null"],
              description:
                "True or false only when the name history classifies the form this way; null means it does not.",
            },
            qualifier: { type: "string" },
            origin: {
              $ref: "#/components/schemas/SearchNamingOriginFactV2",
            },
            attestationPeriod: { type: "string" },
            attestations: {
              type: "array",
              items: { type: "string" },
            },
            problematic: { type: "string", enum: ["recorded"] },
            currentUsage: { type: "string", enum: ["recorded"] },
            claimStatus: {
              type: "string",
              enum: ["established", "claimed", "contested"],
            },
            evidence: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingEvidenceV2",
              },
            },
          },
          required: ["form", "selfGiven", "attestations", "evidence"],
        },
        SearchNamingPositionV2: {
          type: "object",
          properties: {
            statement: { type: "string" },
            claimStatus: {
              type: "string",
              enum: ["established", "claimed", "contested"],
            },
            evidence: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingEvidenceV2",
              },
            },
          },
          required: ["claimStatus", "evidence"],
        },
        SearchNamingDisagreementV2: {
          type: "object",
          properties: {
            positions: {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/components/schemas/SearchNamingPositionV2",
              },
            },
          },
          required: ["positions"],
        },
        SearchNamingPresentationEraV2: {
          type: "object",
          description:
            "A recorded era marker. The feed receives no historical prose through this reader-facing projection.",
          properties: {
            era: {
              type: "string",
              enum: [
                "formerNames",
                "antiquity",
                "middleAges",
                "precolonial",
                "colonization",
                "contemporary",
              ],
            },
          },
          required: ["era"],
        },
        SearchNamingPresentationV2: {
          type: "object",
          description:
            "Reader-facing structured naming facts. Missing facts are omitted rather than inferred or rendered as empty prose.",
          properties: {
            forms: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingPresentationFormV2",
              },
            },
            eras: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingPresentationEraV2",
              },
            },
            disagreements: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingDisagreementV2",
              },
            },
            origin: { type: "string", enum: ["recorded"] },
            problematic: { type: "string", enum: ["recorded"] },
            currentUsage: { type: "string", enum: ["recorded"] },
            evidence: {
              type: "array",
              items: {
                $ref: "#/components/schemas/SearchNamingEvidenceV2",
              },
            },
          },
          required: ["forms", "eras", "disagreements", "evidence"],
        },
        SearchNamingProjectionV2: {
          type: "object",
          description:
            "The server-built naming projection shared by peoples, countries, language families, names and languages in search results.",
          properties: {
            selfGiven: { type: "string" },
            forms: {
              type: "array",
              items: { $ref: "#/components/schemas/SearchNamingFormV2" },
            },
            origin: { type: "string" },
            problem: { type: "string" },
            usageToday: { type: "string" },
            eras: {
              type: "array",
              items: { $ref: "#/components/schemas/SearchNamingEraV2" },
            },
            presentation: {
              $ref: "#/components/schemas/SearchNamingPresentationV2",
            },
          },
          required: ["forms", "eras", "presentation"],
        },
        SearchAnswerV2: {
          type: "object",
          description:
            "The six-block answer for one search row. An optional block whose source the fiche leaves empty is omitted, never returned empty. Text comes from the fiche (`lead`, `question`, accounts); where the fiche writes none, the client composes the sentence from `next.template` and its params. Absent on rows from servers that predate it.",
          properties: {
            kind: {
              type: "string",
              enum: [
                "people",
                "country",
                "language",
                "languageFamily",
                "patronyme",
                "word",
              ],
            },
            title: { type: "string" },
            what: {
              type: "object",
              properties: {
                lead: {
                  type: "string",
                  description:
                    "Written by the fiche (`content.searchAnswer.lead`, 220 characters at most). Absent: the client uses its sentence template.",
                },
                facts: {
                  type: "object",
                  properties: {
                    population: { type: "integer" },
                    countryCount: { type: "integer" },
                    familyId: { type: "string" },
                    peopleCount: { type: "integer" },
                  },
                },
              },
              required: ["facts"],
            },
            origin: {
              type: "object",
              description:
                "Where the name comes from, one account per claim with its own evidence. `debated` is true when accounts are contested or the fiche declares the origin debated; the page then shows every account's first sentence side by side.",
              properties: {
                accounts: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      text: { type: "string" },
                      attribution: {
                        type: "string",
                        enum: ["oral", "written", "linguistic", "synthesis"],
                      },
                      claimStatus: {
                        type: "string",
                        enum: ["established", "claimed", "contested"],
                      },
                      evidence: {
                        type: "array",
                        items: {
                          $ref: "#/components/schemas/SearchNamingEvidenceV2",
                        },
                      },
                    },
                    required: ["text", "evidence"],
                  },
                },
                debated: { type: "boolean" },
              },
              required: ["accounts", "debated"],
            },
            names: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  form: { type: "string" },
                  selfGiven: {
                    type: ["boolean", "null"],
                    description:
                      "Null when the fiche does not classify the form.",
                  },
                  shortLine: { type: "string" },
                  period: { type: "string" },
                  attestedIn: { type: "array", items: { type: "string" } },
                },
                required: ["form", "selfGiven"],
              },
            },
            where: {
              type: "object",
              description:
                "`percent` rows are keyed by people (`peopleId`); every other unit by country (`countryId`). `speakers` is an estimate the fiche declares, in persons, never a sum of peoples' populations. `presence` (patronymes) has a null value.",
              properties: {
                unit: {
                  type: "string",
                  enum: ["population", "speakers", "percent", "presence"],
                },
                estimate: { type: "boolean" },
                rows: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      countryId: { type: "string" },
                      peopleId: { type: "string" },
                      value: { type: ["number", "null"] },
                    },
                  },
                },
                unsplitPercent: { type: "number" },
                documentedPeopleCount: { type: "integer" },
              },
              required: ["unit", "estimate", "rows"],
            },
            next: {
              type: "object",
              description:
                "Either the fiche's own question, or the name of a template and its parameters.",
              properties: {
                question: { type: "string" },
                template: {
                  type: "string",
                  enum: ["migration", "formerName", "distributionGap"],
                },
                params: {
                  type: "object",
                  additionalProperties: {
                    oneOf: [{ type: "string" }, { type: "number" }],
                  },
                },
              },
            },
            sources: {
              type: "object",
              properties: {
                count: {
                  type: "integer",
                  description:
                    "Distinct sources across every account's evidence.",
                },
              },
              required: ["count"],
            },
          },
          required: ["kind", "title", "what", "names", "sources"],
        },
        SearchResponseData: {
          type: "object",
          description:
            "Search result data for one of two exclusive modes. Without `lens`, `results` is the canonical cross-kind ranking for the five mergeable non-quiz kinds: every hit, best first, each row carrying a `kind` discriminator; languages remain a grouped facet, and quiz questions are neither queried nor returned. With `lens=quiz`, only quiz questions are queried and returned, in both `quizzes` and `results`, while every non-quiz array and total is empty or zero. In the main stream, each entity kind is ALSO returned in its own array, already ordered — an exact name match first (accent- and case-insensitive), then ts_rank over the weighted search_vector (migration 043: A = name and autonym, B = exonyms, C/D = prose) OR the accent-insensitive name_unaccent_vector, both matched with a prefix operator on the last word of q (migration 052, REQ-129), multiplied for peoples by a 0.5–1.0 confidence factor. `relevance` is comparable within an array and NOT between arrays: peoples are scored ts_rank × confidence, countries by bare ts_rank, families by a match tier, persons and patronymes by the same prefix/unaccent/trigram ranking as peoples but with no confidence factor (migration 065, REQ-126; migration 066, REQ-135 — patronymes additionally fold in a dmetaphone phonetic match, withheld when the query has an exact answer: migration 108, REQ-201), languages by the same prefix/unaccent ranking with no confidence factor and an exact-match bonus that also fires on the ISO 639-3 id (migration 068, REQ-136). `normalizedScore` is the magnitude that IS comparable across kinds: migration 069 places each kind's raw relevance inside a band chosen by the match class (exact [0.90,1.00], lexical [0.50,0.90], fallback [0.00,0.50]), and it is what `results` sorts on; languages are exposed as a facet only and are not folded into `results`. A result hit may carry `recordedIn`, field paths and their text where its fiche writes the query as a whole word; source notes do not count. A person's link to a studied people is carried by `peopleLinks[].relationLabel` (`membership` | `observation`) and is never confused with that people's own membership.",
          properties: {
            peoples: {
              type: "array",
              items: { $ref: "#/components/schemas/PeopleV2" },
              description:
                "Matching peoples, ranked. An exact answer is the filed name or any name the fiche's history tells, compared on afrik_name_key (migration 109). Each carries relevance, exactMatch, normalizedScore, confidence, languageFamilyName, languageFamilyNameEn (migration 084; null when the family has no English name), historyNames and a snippet whose matched terms are wrapped in [[ ]].",
            },
            countries: {
              type: "array",
              items: { $ref: "#/components/schemas/CountryV2" },
              description:
                "Matching countries, ranked by ts_rank with name_fr outranking etymology. exactMatch also fires on any name the country's history tells (migration 109). Each carries nameEn beside nameFr, relevance, exactMatch, normalizedScore, historyNames and a snippet. Empty when the request carries only a relation scope.",
            },
            families: {
              type: "array",
              items: { $ref: "#/components/schemas/LanguageFamilyV2" },
              description:
                "Matching language families, ranked by afrik_search_language_families (migration 069): accent-insensitive exact (1.0) > prefix (0.6) > substring (0.3) on name_fr — then a prose tier (0.1) through search_vector for a term that appears only in the decolonial text (DEC-028). exactMatch also fires on any name the family's history tells (migration 109). Each carries nameEn beside nameFr, relevance, exactMatch, normalizedScore, historyNames and a snippet.",
            },
            persons: {
              type: "array",
              items: { $ref: "#/components/schemas/PersonSearchResultV2" },
              description:
                "Matching named persons (REQ-126), ranked by afrik_search_persons (migration 065): exact full_name match, then a prefix/accent-insensitive lexical match, then a pg_trgm typo-tolerance fallback. Each carries relevance, exactMatch, normalizedScore, a snippet, and peopleLinks typing its relation to any studied/belonged-to people.",
            },
            patronymes: {
              type: "array",
              items: { $ref: "#/components/schemas/PatronymeSearchResultV2" },
              description:
                "Matching names (REQ-135), ranked by afrik_search_patronymes (migration 066): exact name match, then a prefix/accent-insensitive lexical match, then a dmetaphone phonetic match, then a pg_trgm typo-tolerance fallback. A name reached only through its phonetic key is left out of this array, of patronymesTotal and of total when the query has an exact answer in any kind or in the production ledger (migration 108, REQ-201), and when the response offers a family-name lead beside its results, which stands for the spelling the phonetic key was bridging (DEC-075); a name the history tells is an exact answer too (migration 109). Each carries relevance, exactMatch, normalizedScore, historyNames and a snippet.",
            },
            quizzes: {
              type: "array",
              items: { $ref: "#/components/schemas/QuizSearchResultV2" },
              description:
                "Dedicated quiz-lens page: empty without `lens` and populated only with `lens=quiz` (REQ-121). Matches active-bank questions ranked by afrik_search_quiz (migration 069) on the stem, the stimulus, the explanation and the subject entity's name. Revoked questions are invisible; the options, the correct answer and the explanation are never returned.",
            },
            results: {
              type: "array",
              items: { $ref: "#/components/schemas/SearchHitV2" },
              description:
                "Canonical page for the selected mode, ordered on normalizedScore descending, ties broken on the name collated in French then on the id. A hit carries optional recordedIn field paths and text when its fiche writes the query as a whole word; source notes are excluded. Without `lens`, it merges the main stream and excludes quiz questions; with `lens=quiz`, it contains only quiz questions.",
            },
            languages: {
              type: "array",
              items: { $ref: "#/components/schemas/LanguageSearchResultV2" },
              description:
                "Matching languages (REQ-136), ranked by afrik_search_languages (migration 068): exact match on the ISO 639-3 id, the name or any name the language's history tells (migration 109), then a prefix/accent-insensitive lexical match. Each carries nameEn, familyName, familyNameEn, relevance, exactMatch, historyNames and a snippet.",
            },
            peoplesTotal: {
              type: "integer",
              description:
                "Total people matching the query, not the number returned on this page",
              example: 16,
            },
            countriesTotal: {
              type: "integer",
              description: "Total countries matching the query",
              example: 0,
            },
            familiesTotal: {
              type: "integer",
              description: "Total language families matching the query",
              example: 1,
            },
            personsTotal: {
              type: "integer",
              description: "Total named people matching the query",
              example: 0,
            },
            patronymesTotal: {
              type: "integer",
              description: "Total family names matching the query",
              example: 0,
            },
            quizzesTotal: {
              type: "integer",
              description:
                "Zero without `lens`; the total number of matching active quiz questions with `lens=quiz`.",
              example: 0,
            },
            languagesTotal: {
              type: "integer",
              description: "Total languages matching the query",
              example: 0,
            },
            places: {
              type: "array",
              items: { $ref: "#/components/schemas/PlaceSearchHitV2" },
              description:
                "Matching places (REQ-196), ranked by afrik_search_places (migration 100) on the filed name and every nameHistory name. A grouped facet like languages: not folded into `results`.",
            },
            placesTotal: {
              type: "integer",
              description:
                "Places matching across every page, not only this one",
              example: 0,
            },
            words: {
              type: "array",
              items: { $ref: "#/components/schemas/WordSearchHitV2" },
              description:
                "Matching word fiches (REQ-196), ranked by afrik_search_words (migration 104) on the filed name and every nameHistory name. Each row carries the six-block `answer` of kind `word`, read from its nameHistory. A grouped facet like places: not folded into `results`.",
            },
            wordsTotal: {
              type: "integer",
              description:
                "Word fiches matching across every page, not only this one",
              example: 0,
            },
            total: {
              type: "integer",
              description:
                "Without `lens`, the sum of the eight non-quiz counts, each across every page. With `lens=quiz`, this equals `quizzesTotal`. Changed in 2.2.0: this used to report the size of the returned page, which made it useless for paging.",
              example: 17,
            },
            leads: {
              type: "array",
              items: { $ref: "#/components/schemas/SearchLeadV2" },
              description:
                "Near-miss leads (REQ-125), ranked by pg_trgm similarity alone (migrations 094, 110). When total is 0: up to 3 suggestions across peoples, countries, language families and family names. A family name is also offered as a spelling of the searched name when total is greater than 0 (DEC-075): up to 3 family names, only when nothing answers the query exactly (no hit of any kind with exactMatch, no published word, and, once the search has found family names, no family name the query spells exactly through its filed name or a recorded spelling), only when no fiche the search found writes the query as a word in its own text (a clan or name list, a source note: the spelling is then recorded, not a misspelling), only when the family name or one of its recorded spellings begins with the query's first letter (both folded: lower case, accents and apostrophes removed), and only at similarity >= 0.4. A search scoped with familyId or countryId never gets a family-name lead. Empty otherwise, for a multi-name widening and for quiz-lens searches.",
            },
            nearNames: {
              type: "array",
              items: { $ref: "#/components/schemas/SearchNearNameV2" },
              description:
                "Qualified similar names (REQ-180) for a non-empty search: up to 3 distinct peoples, countries or language families, ranked by pg_trgm similarity and excluding entities already returned by the search. Never a family name (DEC-075). Always empty for zero-result and quiz-lens searches.",
            },
            nameAnswers: {
              type: "array",
              items: { $ref: "#/components/schemas/NameAnswerV2" },
              description:
                "Reviewed, sourced answers to « where does this name come from? » for the searched term (REQ-178), matched on the whole term with accents and case ignored and localized by `lang`. Resolved from the term alone, so a search with no hit can still carry one. Empty for a name nobody has reviewed and for quiz-lens searches.",
            },
            wordAnswers: {
              type: "array",
              items: { $ref: "#/components/schemas/WordAnswerV2" },
              description:
                "The answer to a published word (REQ-184), read from the production registry and matched on the whole term with accents and case ignored. Carried by the envelope and not by a row, because a word answers to no fiche and may come back with no result at all. Empty for a word nobody published and for quiz-lens searches.",
            },
            nameSuggestions: {
              type: "array",
              items: { type: "string" },
              description:
                "Reviewed terms a near spelling may have meant (REQ-125), offered only when `total` is 0: within one edit of the searched term, two from eight letters, and never under four letters. The query is never rewritten; a client presents these as choices. Empty otherwise.",
            },
          },
          required: [
            "peoples",
            "countries",
            "families",
            "persons",
            "patronymes",
            "quizzes",
            "languages",
            "results",
            "peoplesTotal",
            "countriesTotal",
            "familiesTotal",
            "personsTotal",
            "patronymesTotal",
            "quizzesTotal",
            "languagesTotal",
            "total",
            "leads",
            "nearNames",
            "nameAnswers",
            "wordAnswers",
            "nameSuggestions",
          ],
        },
        NameAnswerV2: {
          type: "object",
          description:
            "A reviewed answer to where a name comes from. Written by an editor, never generated per request: rival accounts stay two accounts.",
          properties: {
            term: { type: "string", example: "Lingala" },
            subjects: {
              type: "array",
              description:
                "The fiches this answer is about. Several for a term shared by a collective and its parts; shared spelling does not assert that they are related.",
              items: {
                type: "object",
                properties: {
                  type: {
                    type: "string",
                    enum: [
                      "people",
                      "language",
                      "country",
                      "languageFamily",
                      "person",
                      "patronyme",
                    ],
                  },
                  id: { type: "string" },
                },
                required: ["type", "id"],
              },
            },
            paragraphs: {
              type: "array",
              minItems: 1,
              maxItems: 2,
              items: { type: "string" },
            },
            uncertainty: {
              type: "string",
              description: "What the sources leave unsettled, when anything.",
            },
            sources: {
              type: "array",
              description:
                "One entry per key claim: the statement and the sources behind it, in the shape the source-chain sheet reads.",
              items: { type: "object" },
            },
          },
          required: ["term", "subjects", "paragraphs", "sources"],
        },
        WordAnswerV2: {
          type: "object",
          description:
            "The answer to a published word (REQ-184), built from its record in the production registry. It follows the answer contract of the result page (`kind` is always `word`) and lists the queries that find it. A block with no data is an absent key.",
          properties: {
            kind: { type: "string", enum: ["word"] },
            title: { type: "string", example: "pharaon" },
            queries: {
              type: "array",
              description:
                "The accent-free, lowercase queries the registry files for this word.",
              items: { type: "string" },
            },
            what: {
              type: "object",
              properties: {
                lead: {
                  type: "string",
                  description:
                    "Written in the registry's `answer.lead`; absent when none was written.",
                },
                facts: { type: "object" },
              },
              required: ["facts"],
            },
            origin: {
              type: "object",
              properties: {
                accounts: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      text: { type: "string" },
                      attribution: {
                        type: "string",
                        enum: ["oral", "written", "linguistic", "synthesis"],
                      },
                      evidence: { type: "array", items: { type: "object" } },
                    },
                    required: ["text", "evidence"],
                  },
                },
                debated: { type: "boolean" },
              },
              required: ["accounts", "debated"],
            },
            names: {
              type: "array",
              description:
                "The word's forms, none marked as the one a people gives itself.",
              items: {
                type: "object",
                properties: {
                  form: { type: "string" },
                  selfGiven: { type: ["boolean", "null"] },
                },
                required: ["form", "selfGiven"],
              },
            },
            next: {
              type: "object",
              properties: { question: { type: "string" } },
            },
            path: {
              type: "array",
              description:
                "The form of the word in each language it passed through.",
              items: {
                type: "object",
                properties: {
                  form: { type: "string" },
                  language: { type: "string" },
                  period: { type: "string" },
                },
                required: ["form", "language"],
              },
            },
            publications: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  network: { type: "string" },
                  url: { type: "string" },
                  format: { type: "string" },
                  publishedAt: { type: "string" },
                },
                required: ["network", "url"],
              },
            },
            sources: {
              type: "object",
              properties: { count: { type: "integer" } },
              required: ["count"],
            },
          },
          required: ["kind", "title", "queries", "what", "names", "sources"],
        },
        SearchLeadV2: {
          type: "object",
          description:
            "A near-miss lead (REQ-125): what the search engine almost understood. A people, country or family lead is returned only when the main search's total is 0; a family-name lead is a spelling of the searched name and may come beside results (DEC-075).",
          properties: {
            kind: {
              type: "string",
              enum: ["people", "country", "family", "patronyme"],
              description:
                "The entity kind this lead belongs to. `patronyme` is a family name, offered under its filed name.",
            },
            id: { type: "string", description: "The entity's own identifier." },
            name: { type: "string", description: "The entity's display name." },
            matchedForm: {
              type: "string",
              description:
                "The form that scored (migrations 110, 111 and 113). For a people, a piece of its filed name, its self-appellation or an exonym that is one name: each field is cut at « , », « ; », « ou » and a slash between spaces, never inside a bracket nor at a slash inside a word (« Hai//om » writes a click), and each piece loses its trailing bracket. A piece is one name when it has three words at most, made of letters, accents, hyphens, apostrophes and click marks, and opens on a capital, a letter with no case (ǂHoan), click marks before a letter (« !Kung »), a class prefix of up to eight lower-case letters before a capital (« amaXhosa », « abakwaManala ») or a class prefix of one or two lower-case letters joined by a hyphen to a lower-case one (« a-liyan »). Any other piece, such as « pl. Abaganda) », is never scored; « Baganda / Ganda » gives Baganda and Ganda. For a family name, its filed name as filed, or a recorded spelling that is one name: « jarra » reaches Diarra through its spelling Jara. For a country or a language family, its name as filed. Optional: absent from a database without migration 110.",
              example: "Jara",
            },
            similarity: {
              type: "number",
              description:
                "pg_trgm similarity of the folded query against matchedForm, the form that scored: in [0.2, 1] for a people, country or family, in [0.4, 1] for a family name.",
              example: 0.27,
            },
          },
          required: ["kind", "id", "name", "similarity"],
        },
        SearchNearNameV2: {
          type: "object",
          description:
            "A name qualified by the API as similar to a non-empty search, with its pg_trgm similarity. It is a distinct entity from every returned people, country and language-family result.",
          properties: {
            kind: {
              type: "string",
              enum: ["people", "country", "family"],
            },
            id: { type: "string" },
            name: { type: "string" },
            similarity: {
              type: "number",
              minimum: 0.2,
              maximum: 1,
            },
          },
          required: ["kind", "id", "name", "similarity"],
        },
        QuizSearchResultV2: {
          type: "object",
          description:
            "A quiz-bank search hit (REQ-121). The projection is a closed list: options_fr and correct_option are the answer key and explanation_fr states the answer in prose, so all three are searched and none is returned — finding a question through search must not answer it.",
          properties: {
            id: { type: "string", example: "b1f0e2c4-…" },
            prompt: {
              type: "string",
              description: "The question stem, as asked.",
              example: "Quel est l'autonyme des Wolof ?",
            },
            entityType: {
              type: "string",
              description: "The subject's kind — `people` or `country`.",
              example: "people",
            },
            entityId: { type: "string", example: "PPL_WOLOF" },
            subjectName: {
              type: ["string", "null"],
              description:
                "French name of the people or country the question is about — how a reader reaches the bank, since nobody searches the wording of a question.",
              example: "Wolof",
            },
            relevance: { type: "number", example: 0.42 },
            exactMatch: {
              type: "boolean",
              description:
                "True when the reader named the question's subject, not when they retyped the stem.",
            },
            normalizedScore: {
              type: "number",
              minimum: 0,
              maximum: 1,
              description:
                "Cross-kind ranking score on [0,1] (migration 069), the magnitude `results` sorts on.",
              example: 0.94,
            },
            snippet: {
              type: ["string", "null"],
              description:
                "Match excerpt over the subject, the stem and the stimulus only; matched terms are wrapped in [[ ]]. Never draws on the explanation.",
            },
          },
          required: [
            "id",
            "prompt",
            "entityType",
            "entityId",
            "subjectName",
            "relevance",
            "exactMatch",
            "normalizedScore",
            "snippet",
          ],
        },
        SearchHistoryNamesV2: {
          type: "array",
          items: { type: "string" },
          description:
            "Search rows only (migration 109, REQ-135): every name the fiche's history tells (nameHistory.names[].nameText), in history order and spelt as the fiche writes it. The row answers the query exactly when any of them, folded by afrik_name_key, equals the folded query. An empty array when the fiche has no history block.",
          example: ["Fulɓe", "Peul", "Fulani"],
        },
        SearchHitV2: {
          type: "object",
          description:
            "One row of the canonical cross-kind ranking. The grouped arrays answer what a query found among peoples, or among countries; this answers what it found, best first, whatever the kind.",
          properties: {
            kind: {
              type: "string",
              enum: [
                "people",
                "country",
                "languageFamily",
                "person",
                "patronyme",
                "quiz",
              ],
              description:
                "Which array of this same response carries the full record for this id.",
            },
            id: { type: "string", example: "PPL_WOLOF" },
            name: {
              type: "string",
              description:
                "The hit's display name in the requested locale, with French fallback — the question stem for a quiz row.",
              example: "Wolof",
            },
            normalizedScore: {
              type: "number",
              minimum: 0,
              maximum: 1,
              description:
                "Cross-kind ranking score on [0,1] (migration 069). The match class picks a disjoint band and the kind's own raw relevance is placed inside it, so the class always dominates and the raw magnitude — measured on a different scale per kind — only breaks ties within one class.",
              example: 0.94,
            },
            snippet: {
              type: ["string", "null"],
              description:
                "Match excerpt where the kind provides one; matched terms are wrapped in [[ ]].",
            },
            recordedIn: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fieldPath: {
                    type: "string",
                    description: "Path in the fiche's counted content fields.",
                  },
                  text: {
                    type: "string",
                    description: "Text value of that field in the fiche.",
                  },
                },
                required: ["fieldPath", "text"],
              },
              description:
                "Optional field paths and their text where the fiche records the query as a whole word. Names, lists and prose count; sources[].notes does not.",
            },
          },
          required: ["kind", "id", "name", "normalizedScore", "snippet"],
        },
        SearchResponse: {
          type: "object",
          description: "Module #0 envelope for /v2/search (ETNI-38)",
          properties: {
            data: { $ref: "#/components/schemas/SearchResponseData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        SearchCompanionSubject: {
          type: "object",
          description:
            "One typed subject used to resolve companion content. The identifier must match its type: PPL_* for people, ISO 3166-1 alpha-3 for countries, FLG_* for language families, ISO 639-3 lowercase for languages, and PAT_* for patronymes.",
          properties: {
            entityType: {
              type: "string",
              enum: [
                "people",
                "country",
                "languageFamily",
                "language",
                "patronyme",
              ],
            },
            entityId: {
              type: "string",
              minLength: 1,
              example: "PPL_BASSA",
            },
          },
          required: ["entityType", "entityId"],
        },
        SearchCompanionWordMatch: {
          type: "object",
          description:
            "A short found by the word the reader typed, not by an entity: there is no subject to name, so the match carries the word itself, lowercased and without accents.",
          properties: {
            relation: { type: "string", enum: ["word"] },
            word: { type: "string", minLength: 1, example: "zombie" },
          },
          required: ["relation", "word"],
        },
        SearchCompanionMatch: {
          type: "object",
          description:
            "Why this individual item is related to the requested subjects. Provenance is item-level because different shelves and items may come from different widening rings.",
          properties: {
            relation: {
              type: "string",
              enum: [
                "exact",
                "linked-family",
                "linked-people",
                "linked-country",
                "recent",
              ],
            },
            entityType: {
              type: "string",
              enum: [
                "people",
                "country",
                "languageFamily",
                "language",
                "patronyme",
              ],
            },
            entityId: {
              type: "string",
              minLength: 1,
              example: "PPL_BASSA",
            },
          },
          required: ["relation", "entityType", "entityId"],
        },
        SearchCompanionSource: {
          type: "object",
          properties: {
            title: { type: "string", minLength: 1 },
            url: { type: ["string", "null"], format: "uri" },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified"],
            },
            notes: { type: "string", minLength: 1 },
            sourceKind: {
              type: "string",
              enum: [...SOURCE_KINDS],
              description:
                "What kind of work the source is. Absent when the source records none.",
            },
          },
          required: ["title", "url", "tier"],
        },
        SearchCompanionPoster: {
          type: "object",
          properties: {
            src: { type: "string", minLength: 1 },
            alt: { type: "string", minLength: 1 },
            width: { type: "integer", minimum: 1 },
            height: { type: "integer", minimum: 1 },
          },
          required: ["src", "alt", "width", "height"],
        },
        SearchCompanionIllustration: {
          type: "object",
          properties: {
            src: { type: "string", minLength: 1 },
            alt: { type: "string", minLength: 1 },
            credit: { type: "string", minLength: 1 },
            licenceUrl: { type: "string", format: "uri" },
            filePage: { type: "string", format: "uri" },
          },
          required: ["src", "alt", "credit"],
        },
        SearchCompanionShort: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1 },
            href: { type: "string", minLength: 1 },
            name: { type: "string", minLength: 1 },
            description: { type: "string", minLength: 1 },
            publishedAt: {
              oneOf: [
                { type: "string", format: "date" },
                { type: "string", format: "date-time" },
              ],
            },
            durationSeconds: { type: "integer", minimum: 1 },
            watchUrl: { type: "string", format: "uri" },
            poster: { $ref: "#/components/schemas/SearchCompanionPoster" },
            source: { $ref: "#/components/schemas/SearchCompanionSource" },
            match: {
              oneOf: [
                { $ref: "#/components/schemas/SearchCompanionMatch" },
                { $ref: "#/components/schemas/SearchCompanionWordMatch" },
              ],
            },
          },
          required: [
            "id",
            "href",
            "name",
            "description",
            "publishedAt",
            "durationSeconds",
            "watchUrl",
            "poster",
            "source",
            "match",
          ],
        },
        SearchCompanionAnecdote: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1 },
            contentLanguage: { type: "string", enum: ["fr"] },
            headline: { type: "string", minLength: 1 },
            body: {
              type: "array",
              minItems: 1,
              maxItems: 2,
              items: { type: "string", minLength: 1 },
            },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified"],
            },
            sources: {
              type: "array",
              minItems: 1,
              items: { $ref: "#/components/schemas/SearchCompanionSource" },
            },
            illustration: {
              $ref: "#/components/schemas/SearchCompanionIllustration",
            },
            match: { $ref: "#/components/schemas/SearchCompanionMatch" },
          },
          required: [
            "id",
            "contentLanguage",
            "headline",
            "body",
            "tier",
            "sources",
            "illustration",
            "match",
          ],
        },
        SearchCompanionProverbOriginal: {
          type: "object",
          properties: {
            text: { type: "string", minLength: 1 },
            lang: { type: "string", minLength: 2 },
            language: { type: "string", minLength: 1 },
          },
          required: ["text", "lang", "language"],
        },
        SearchCompanionProverb: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1 },
            contentLanguage: { type: "string", enum: ["fr"] },
            text: { type: "string", minLength: 1 },
            meaning: { type: "string", minLength: 1 },
            original: {
              oneOf: [
                {
                  $ref: "#/components/schemas/SearchCompanionProverbOriginal",
                },
                { type: "null" },
              ],
            },
            origin: {
              type: "object",
              properties: {
                status: { type: "string", enum: ["attested"] },
                note: { type: "string" },
              },
              required: ["status", "note"],
            },
            sources: {
              type: "array",
              minItems: 1,
              items: { $ref: "#/components/schemas/SearchCompanionSource" },
            },
            match: { $ref: "#/components/schemas/SearchCompanionMatch" },
          },
          required: [
            "id",
            "contentLanguage",
            "text",
            "meaning",
            "original",
            "origin",
            "sources",
            "match",
          ],
        },
        SearchCompanionQuizOption: {
          oneOf: [
            { type: "string" },
            {
              type: "object",
              properties: {
                autonym: { type: "string" },
                exonym: { type: "string" },
              },
              required: ["autonym"],
            },
          ],
        },
        SearchCompanionQuiz: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1 },
            templateId: {
              type: "string",
              enum: [
                "T1",
                "T2",
                "T3",
                "T4",
                "T6",
                "T7",
                "T8",
                "T9",
                "T10",
                "T11",
                "T12",
                "T13",
                "T14",
                "T15",
                "T16",
                "T17",
                "T18",
              ],
            },
            contentLanguage: { type: "string", enum: ["fr"] },
            prompt: { type: "string", minLength: 1 },
            stimulus: { type: ["string", "null"] },
            options: {
              type: "array",
              minItems: 2,
              items: { $ref: "#/components/schemas/SearchCompanionQuizOption" },
            },
            correctOption: { type: "integer", minimum: 0, maximum: 3 },
            explanation: { type: "string", minLength: 1 },
            assertionId: { type: "string", minLength: 1 },
            source: { $ref: "#/components/schemas/SearchCompanionSource" },
            entity: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["people", "country"] },
                id: { type: "string", minLength: 1 },
              },
              required: ["type", "id"],
            },
            match: { $ref: "#/components/schemas/SearchCompanionMatch" },
          },
          required: [
            "id",
            "templateId",
            "contentLanguage",
            "prompt",
            "stimulus",
            "options",
            "correctOption",
            "explanation",
            "assertionId",
            "source",
            "entity",
            "match",
          ],
        },
        SearchCompanionShortSelection: {
          type: "object",
          properties: {
            count: {
              type: "integer",
              minimum: 0,
              description:
                "Total matching items before the response limit is applied.",
            },
            items: {
              type: "array",
              maxItems: 6,
              items: { $ref: "#/components/schemas/SearchCompanionShort" },
            },
          },
          required: ["count", "items"],
        },
        SearchCompanionAnecdoteSelection: {
          type: "object",
          properties: {
            count: {
              type: "integer",
              minimum: 0,
              description:
                "Total matching items before the response limit is applied.",
            },
            items: {
              type: "array",
              maxItems: 3,
              items: {
                $ref: "#/components/schemas/SearchCompanionAnecdote",
              },
            },
          },
          required: ["count", "items"],
        },
        SearchCompanionProverbSelection: {
          type: "object",
          properties: {
            count: {
              type: "integer",
              minimum: 0,
              description:
                "Total matching items before the response limit is applied.",
            },
            items: {
              type: "array",
              maxItems: 2,
              items: { $ref: "#/components/schemas/SearchCompanionProverb" },
            },
          },
          required: ["count", "items"],
        },
        SearchCompanionQuizSelection: {
          type: "object",
          properties: {
            count: {
              type: "integer",
              minimum: 0,
              description:
                "Total matching quiz items before the single-item response limit is applied.",
            },
            item: {
              oneOf: [
                { $ref: "#/components/schemas/SearchCompanionQuiz" },
                { type: "null" },
              ],
            },
          },
          required: ["count", "item"],
        },
        SearchCompanionsData: {
          type: "object",
          properties: {
            subjects: {
              type: "array",
              maxItems: 20,
              items: { $ref: "#/components/schemas/SearchCompanionSubject" },
            },
            shorts: {
              $ref: "#/components/schemas/SearchCompanionShortSelection",
            },
            anecdotes: {
              $ref: "#/components/schemas/SearchCompanionAnecdoteSelection",
            },
            proverbs: {
              $ref: "#/components/schemas/SearchCompanionProverbSelection",
            },
            quiz: {
              $ref: "#/components/schemas/SearchCompanionQuizSelection",
            },
          },
          required: ["subjects", "shorts", "anecdotes", "proverbs", "quiz"],
        },
        SearchCompanionsResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/SearchCompanionsData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PeopleSummaryV2: {
          type: "object",
          description:
            "Lightweight people reference embedded in a name record.",
          properties: {
            id: {
              type: "string",
              description: "Identifiant PPL_*",
              example: "PPL_JIENG",
            },
            nameMain: { type: "string", example: "Jieng" },
            autonym: {
              type: ["string", "null"],
              description: "Self-appellation (endonym), when known",
              example: "Jieng",
            },
            slug: {
              type: "string",
              description: "URL slug — the PPL_* id",
              example: "PPL_JIENG",
            },
          },
          required: ["id", "nameMain", "autonym", "slug"],
        },
        NameRecordV2: {
          type: "object",
          description:
            "A single name-variant record (endonym | exonym | historical_spelling | surname).",
          properties: {
            id: { type: "string", format: "uuid" },
            peopleId: { type: "string", example: "PPL_JIENG" },
            nameText: { type: "string", example: "Dinka" },
            nameType: {
              type: "string",
              enum: ["endonym", "exonym", "historical_spelling", "surname"],
              example: "exonym",
            },
            languageOfOrigin: { type: ["string", "null"], example: "din" },
            meaning: { type: ["string", "null"] },
            periodLabel: { type: ["string", "null"] },
            imposedBy: {
              type: ["string", "null"],
              example: "colonial administration",
            },
            impositionPeriod: { type: ["string", "null"] },
            whyProblematic: { type: ["string", "null"] },
            contemporaryUsage: { type: ["string", "null"] },
            sortRank: { type: "integer", example: 1 },
            people: {
              oneOf: [
                { $ref: "#/components/schemas/PeopleSummaryV2" },
                { type: "null" },
              ],
            },
          },
          required: [
            "id",
            "peopleId",
            "nameText",
            "nameType",
            "sortRank",
            "people",
          ],
        },
        ListNamesData: {
          type: "object",
          description: "GET /v2/names result data.",
          properties: {
            names: {
              type: "array",
              items: { $ref: "#/components/schemas/NameRecordV2" },
            },
            total: { type: "integer", example: 2 },
          },
          required: ["names", "total"],
        },
        ListNamesResponse: {
          type: "object",
          description: "Module #0 envelope for /v2/names (ETNI-471)",
          properties: {
            data: { $ref: "#/components/schemas/ListNamesData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        ComparisonEntity: {
          type: "object",
          description:
            "One compared entity. Section keys are the strict-model content keys for its type; a section absent from the source fiche is an explicit `null`, never omitted.",
          properties: {
            type: {
              type: "string",
              enum: ["peuple", "pays", "famille"],
              description: "Internal AFRIK entity type",
            },
            id: {
              type: "string",
              description: "PPL_*, ISO 3166-1 alpha-3, or FLG_* id",
              example: "PPL_SHONA",
            },
            label: { type: "string", example: "Shona" },
          },
          required: ["type", "id", "label"],
          additionalProperties: {
            description:
              "Comparable section value (nullable), keyed by content section name (e.g. appellations, origins, culture).",
          },
        },
        CompareData: {
          type: "object",
          description: "GET /v2/compare result data.",
          properties: {
            entityType: {
              type: "string",
              enum: ["peoples", "countries", "language-families"],
            },
            entities: {
              type: "array",
              minItems: 2,
              maxItems: 3,
              items: { $ref: "#/components/schemas/ComparisonEntity" },
            },
          },
          required: ["entityType", "entities"],
        },
        CompareResponse: {
          type: "object",
          description: "Module #0 envelope for /v2/compare (ETNI-480)",
          properties: {
            data: { $ref: "#/components/schemas/CompareData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        NameHistorySourceV2: {
          type: "object",
          description:
            "A source of a name-history account. An oral source is never refused for having no URL or no page (REQ-195): it names what it can of its narrative, carrier and place.",
          properties: {
            title: { type: "string", minLength: 1 },
            author: { type: "string", minLength: 1 },
            year: { type: ["integer", "null"] },
            url: { type: ["string", "null"] },
            tier: { type: "string", enum: [...SOURCE_TIERS] },
            source_kind: { type: "string", enum: [...SOURCE_KINDS] },
            page: { type: "string", minLength: 1 },
            narrative: { type: "string", minLength: 1 },
            carrier: { type: "string", minLength: 1 },
            place: { type: "string", minLength: 1 },
            notes: { type: "string" },
          },
          required: ["title", "author", "year", "url", "tier", "source_kind"],
        },
        NameHistoryAccountV2: {
          type: "object",
          description:
            "One dated account of a name. Accounts sharing a hypothesisGroup are competing hypotheses, shown side by side and never ranked.",
          properties: {
            accountId: {
              type: "string",
              pattern: "^a[0-9a-z]{6}$",
              example: "a6fx997",
              description:
                "The account's stable identifier, unique within its fiche: assigned once and never changed or reused, whatever later happens to the account's text, period or position (REQ-220).",
            },
            period: {
              type: "object",
              description:
                "Integer years, negative before the common era; either bound may be unknown. `label` is what the reader reads.",
              properties: {
                from: { type: ["integer", "null"] },
                to: { type: ["integer", "null"] },
                label: { type: "string", minLength: 1 },
              },
              required: ["from", "to", "label"],
            },
            era: {
              type: "string",
              enum: ["polity", "colonial", "modern"],
              description:
                "The great era of the territory the account is about, at its period: before colonial rule, under it, or since independence. Absent when the account does not settle where or when.",
            },
            statement: { type: "string", minLength: 1 },
            aspect: {
              type: "string",
              enum: ["meaning", "imposition", "usage"],
              description:
                "What the account says of the name as a whole: its meaning, who imposed it and why that is a problem, or how it is used today.",
            },
            formAsWritten: {
              type: "string",
              minLength: 1,
              description:
                "A written trace of the name: the form exactly as the cited document spells it, cited at its page.",
            },
            hypothesisGroup: { type: "string", minLength: 1 },
            birth: {
              type: "boolean",
              enum: [true],
              description:
                "The earliest origin of this name the project knows; at most one per name.",
            },
            before: {
              type: "boolean",
              enum: [true],
              description: "What existed before this name.",
            },
            actors: {
              type: "array",
              description:
                "Context for the reader, never the author of a name.",
              items: {
                type: "object",
                properties: {
                  name: { type: "string", minLength: 1 },
                  role: { type: "string", minLength: 1 },
                  personId: { type: "string", minLength: 1 },
                },
                required: ["name", "role"],
              },
            },
            sources: {
              type: "array",
              minItems: 1,
              items: { $ref: "#/components/schemas/NameHistorySourceV2" },
            },
          },
          required: ["period", "statement", "sources"],
        },
        WordSearchHitV2: {
          type: "object",
          description:
            "A word search hit (REQ-196): exact name match, then a prefix match on any of its names, then a pg_trgm fallback; normalizedScore is the cross-kind scale of migration 069.",
          properties: {
            id: { type: "string", example: "WRD_RACE" },
            nameMain: { type: "string", example: "race" },
            wordLanguage: { type: "string", example: "fra" },
            definition: { type: "string" },
            nameHistory: { $ref: "#/components/schemas/NameHistoryV2" },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: { $ref: "#/components/schemas/SearchAnswerV2" },
            relevance: { type: "number" },
            exactMatch: { type: "boolean" },
            normalizedScore: { type: "number", minimum: 0, maximum: 1 },
          },
          required: ["id", "nameMain", "exactMatch", "normalizedScore"],
        },
        WordSummaryV2: {
          type: "object",
          description: "One row of the word list (REQ-196).",
          properties: {
            id: { type: "string", example: "WRD_RACE" },
            nameMain: { type: "string", example: "race" },
            wordLanguage: { type: "string", example: "fra" },
          },
          required: ["id", "nameMain", "wordLanguage"],
        },
        WordV2: {
          type: "object",
          description:
            "A word fiche (REQ-196): a word whose history explains Africa through its names. `names` lists every name the word answers to — its filed name, then each nameText of its nameHistory — with no form promoted over another; `nameHistory`, always present for a word, tells where each comes from.",
          properties: {
            id: { type: "string", example: "WRD_RACE" },
            nameMain: { type: "string", example: "race" },
            names: {
              type: "array",
              items: { type: "string" },
              example: ["race"],
            },
            wordLanguage: {
              type: "string",
              description: "ISO 639-3 code of the language of the word.",
              example: "fra",
            },
            definition: {
              type: "string",
              description: "One sentence: what the word means today.",
            },
            relatedSubjects: {
              type: "array",
              description:
                "Fiches of any class the word is tied to, with the fiche's own sentence saying how.",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", example: "FLG_MANDE" },
                  relation: { type: "string" },
                },
                required: ["id", "relation"],
              },
            },
            gaps: { type: "array", items: { type: "string" } },
            sources: { type: "array", items: { type: "object" } },
            nameHistory: { $ref: "#/components/schemas/NameHistoryV2" },
          },
          required: [
            "id",
            "nameMain",
            "names",
            "wordLanguage",
            "definition",
            "relatedSubjects",
            "gaps",
            "sources",
            "nameHistory",
          ],
        },
        WordDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/WordV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        WordListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/WordSummaryV2" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        NameHistoryV2: {
          type: "object",
          description:
            "The subject's name history (REQ-196, ARCH-028): one shape on every subject, validated by the one shared schema before it is loaded. Absent when the fiche declares none yet.",
          properties: {
            summary: { type: "string", minLength: 1 },
            selfNameUnknown: {
              type: "boolean",
              enum: [true],
              description:
                "No source gives the name the people uses for itself; no name is then self-given.",
            },
            names: {
              type: "array",
              minItems: 1,
              items: {
                type: "object",
                properties: {
                  nameText: { type: "string", minLength: 1 },
                  nameStatus: { type: "string", enum: ["current", "former"] },
                  selfGiven: { type: "boolean" },
                  languageOfOrigin: { type: ["string", "null"] },
                  namedBy: { type: ["string", "null"] },
                  shortLine: {
                    type: "string",
                    minLength: 1,
                    maxLength: 120,
                    description:
                      "One sentence a reader understands without context.",
                  },
                  usedIn: {
                    type: "array",
                    items: { type: "string", minLength: 1 },
                    description:
                      "ISO 639-3 codes of the languages the name is used in.",
                  },
                  pronunciation: {
                    type: "object",
                    properties: {
                      respelling: { type: "string", minLength: 1 },
                      audio: {
                        type: ["object", "null"],
                        properties: {
                          url: { type: "string", minLength: 1 },
                          consent: { type: "string", minLength: 1 },
                        },
                        required: ["url", "consent"],
                      },
                      source: {
                        $ref: "#/components/schemas/NameHistorySourceV2",
                      },
                    },
                    required: ["respelling", "audio", "source"],
                  },
                  periodLabel: {
                    type: "string",
                    minLength: 1,
                    description: "When the name is or was in use.",
                  },
                  variantSpelling: {
                    type: "boolean",
                    enum: [true],
                    description:
                      "Another spelling of a name rather than a name of its own.",
                  },
                  accounts: {
                    type: "array",
                    items: {
                      $ref: "#/components/schemas/NameHistoryAccountV2",
                    },
                  },
                },
                required: [
                  "nameText",
                  "nameStatus",
                  "selfGiven",
                  "languageOfOrigin",
                  "namedBy",
                  "accounts",
                ],
              },
            },
          },
          required: ["summary", "names"],
        },
        CountryV2: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Code ISO 3166-1 alpha-3",
              example: "ZWE",
            },
            nameFr: {
              type: "string",
              example: "Zimbabwe",
            },
            nameEn: {
              type: "string",
              description:
                "English name of ordinary use, in the state's own English form (Chad, Côte d'Ivoire, Cabo Verde, The Gambia). Absent until the next data reload fills migration 084's column.",
              example: "Zimbabwe",
            },
            nameOfficial: {
              type: "string",
              example: "Republic of Zimbabwe",
            },
            etymology: {
              type: "string",
            },
            content: {
              type: "object",
              description: "Contenu évolutif en JSONB",
            },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: {
              $ref: "#/components/schemas/SearchAnswerV2",
            },
            historyNames: {
              $ref: "#/components/schemas/SearchHistoryNamesV2",
            },
            nameHistory: {
              $ref: "#/components/schemas/NameHistoryV2",
            },
          },
        },
        PeopleV2: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Identifiant PPL_*",
              example: "PPL_SHONA",
            },
            nameMain: {
              type: "string",
              example: "Shona",
            },
            languageFamilyId: {
              type: "string",
              description: "Identifiant FLG_*",
              example: "FLG_BANTU",
            },
            currentCountries: {
              type: "array",
              items: {
                type: "string",
              },
              example: ["ZWE", "MOZ"],
            },
            content: {
              type: "object",
              description: "Contenu évolutif en JSONB",
            },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: {
              $ref: "#/components/schemas/SearchAnswerV2",
            },
            historyNames: {
              $ref: "#/components/schemas/SearchHistoryNamesV2",
            },
            nameHistory: {
              $ref: "#/components/schemas/NameHistoryV2",
            },
          },
        },
        PersonPeopleLinkV2: {
          type: "object",
          description:
            "A person's typed link to a people (migration 057, REQ-126): membership (belongs to the people) or observation (studied the people — e.g. an ethnographer). Never inferred — always the value the fiche declares.",
          properties: {
            peopleId: {
              type: "string",
              description: "Identifiant PPL_*",
              example: "PPL_BAMBARA",
            },
            relationLabel: {
              type: "string",
              enum: ["membership", "observation"],
              example: "observation",
            },
          },
          required: ["peopleId", "relationLabel"],
        },
        PersonSearchResultV2: {
          type: "object",
          description:
            "A named person search hit (ARCH-018, REQ-126) — an ethnographer, author, informant, translator, historian, etc.",
          properties: {
            id: {
              type: "string",
              description: "Identifiant PER_*",
              example: "PER_MODIBO_KEITA",
            },
            fullName: {
              type: "string",
              example: "Modibo Keïta",
            },
            roleCategory: {
              type: "string",
              example: "ethnographer",
            },
            relevance: {
              type: "number",
              example: 0.82,
            },
            exactMatch: {
              type: "boolean",
              example: false,
            },
            normalizedScore: {
              type: "number",
              minimum: 0,
              maximum: 1,
              description:
                "Cross-kind ranking score on [0,1] (migration 069), the magnitude `results` sorts on.",
              example: 0.94,
            },
            snippet: {
              type: "string",
              description:
                "Match excerpt over fullName and roleCategory; matched terms are wrapped in [[ ]].",
            },
            peopleLinks: {
              type: "array",
              items: { $ref: "#/components/schemas/PersonPeopleLinkV2" },
              description:
                "This person's typed links to studied/belonged-to peoples — never collapsed into membership.",
            },
          },
          required: [
            "id",
            "fullName",
            "roleCategory",
            "relevance",
            "exactMatch",
            "normalizedScore",
            "snippet",
            "peopleLinks",
          ],
        },
        PatronymeSearchResultV2: {
          type: "object",
          description:
            "A name (patronyme) search hit (REQ-135), ranked by afrik_search_patronymes (migration 066): exact name match, then a prefix/accent-insensitive lexical match, then a dmetaphone phonetic match (bridging spellings like Keyta/Keïta), then a pg_trgm typo-tolerance fallback. A name reached only through its phonetic key is offered only when nothing answers the query exactly (migration 108, REQ-201).",
          properties: {
            id: {
              type: "string",
              description: "Identifiant PATR_*",
              example: "PATR_KEITA",
            },
            nameMain: {
              type: "string",
              example: "Keïta",
            },
            nameSystem: {
              type: "string",
              description: "DEC-039's naming-system discriminant.",
              example: "patronymic",
            },
            casteOrSocialFunction: {
              type: ["string", "null"],
            },
            content: {
              type: "object",
              description: "Evolutionary JSONB content, forwarded opaquely.",
            },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: {
              $ref: "#/components/schemas/SearchAnswerV2",
            },
            associatedPeoples: {
              type: "array",
              description:
                "Associated peoples whose fiche exists, resolved to their main name in fiche order — ETNI-1859. Absent when the name declares no people.",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", example: "PPL_MANDINGUE" },
                  name: { type: "string", example: "Mandingue" },
                },
                required: ["id", "name"],
              },
            },
            relevance: {
              type: "number",
              example: 0.82,
            },
            exactMatch: {
              type: "boolean",
              example: false,
            },
            normalizedScore: {
              type: "number",
              minimum: 0,
              maximum: 1,
              description:
                "Cross-kind ranking score on [0,1] (migration 069), the magnitude `results` sorts on.",
              example: 0.94,
            },
            snippet: {
              type: "string",
              description:
                "Match excerpt over nameMain; matched terms are wrapped in [[ ]].",
            },
            historyNames: {
              $ref: "#/components/schemas/SearchHistoryNamesV2",
            },
          },
          required: [
            "id",
            "nameMain",
            "nameSystem",
            "casteOrSocialFunction",
            "content",
            "relevance",
            "exactMatch",
            "normalizedScore",
            "snippet",
          ],
        },
        LanguageSearchResultV2: {
          type: "object",
          description:
            "A language search hit (REQ-136), ranked by afrik_search_languages (migration 068): exact match on the ISO 639-3 id or the accent/case-insensitive name, then a prefix/accent-insensitive lexical match over the weighted search_vector (migration 055) OR name_unaccent_vector (this migration).",
          properties: {
            id: {
              type: "string",
              description: "ISO 639-3 code",
              example: "swa",
            },
            name: {
              type: "string",
              example: "Swahili",
            },
            nameEn: {
              type: ["string", "null"],
              description:
                "The fiche's English name (content.nameEn), carried as fiche data and not searched; null when the fiche carries none.",
              example: "Swahili",
            },
            familyId: {
              type: "string",
              description: "Identifiant FLG_*",
              example: "FLG_NIGER_CONGO",
            },
            familyName: {
              type: ["string", "null"],
              example: "Niger-Congo",
            },
            familyNameEn: {
              type: ["string", "null"],
              example: "Niger-Congo",
            },
            content: {
              type: "object",
              description: "Evolutionary JSONB content, forwarded opaquely.",
            },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: {
              $ref: "#/components/schemas/SearchAnswerV2",
            },
            relevance: {
              type: "number",
              example: 0.82,
            },
            exactMatch: {
              type: "boolean",
              description:
                'Fires on the ISO 639-3 id as well as on the name — a reader who types "swa" has named the language exactly as precisely as one who types "Swahili".',
              example: false,
            },
            snippet: {
              type: "string",
              description:
                "Match excerpt over name; matched terms are wrapped in [[ ]].",
            },
            historyNames: {
              $ref: "#/components/schemas/SearchHistoryNamesV2",
            },
          },
          required: [
            "id",
            "name",
            "familyId",
            "familyName",
            "content",
            "relevance",
            "exactMatch",
            "snippet",
          ],
        },
        LanguageFamilyV2: {
          type: "object",
          properties: {
            id: {
              type: "string",
              description: "Identifiant FLG_*",
              example: "FLG_BANTU",
            },
            nameFr: {
              type: "string",
              example: "Bantou",
            },
            nameEn: {
              type: "string",
              example: "Bantu",
            },
            peopleCount: {
              type: "integer",
              minimum: 0,
              description:
                "Number of afrik_peoples rows carrying this family's id, computed from stored rows (REQ-108) — not the fiche-declared associatedPeoples length.",
              example: 28,
            },
            associatedPeoples: {
              type: "array",
              description:
                "Canonical associated peoples derived from afrik_peoples.language_family_id.",
              items: {
                type: "object",
                required: ["name", "peopleId"],
                properties: {
                  name: {
                    type: "string",
                    example: "Shona",
                  },
                  peopleId: {
                    type: "string",
                    description: "Stable PPL_* identifier.",
                    example: "PPL_SHONA",
                  },
                },
              },
            },
            content: {
              type: "object",
              description:
                "Evolutionary JSONB content. Its associatedPeoples property is a legacy compatibility copy derived from the canonical top-level array.",
            },
            naming: {
              $ref: "#/components/schemas/SearchNamingProjectionV2",
            },
            answer: {
              $ref: "#/components/schemas/SearchAnswerV2",
            },
            historyNames: {
              $ref: "#/components/schemas/SearchHistoryNamesV2",
            },
            nameHistory: {
              $ref: "#/components/schemas/NameHistoryV2",
            },
          },
        },
        LanguageSourceV2: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1 },
            title: { type: "string", minLength: 1 },
            url: { type: ["string", "null"] },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified"],
            },
            notes: { type: ["string", "null"] },
          },
          required: ["id", "title", "url", "tier"],
        },
        LanguageV2: {
          type: "object",
          properties: {
            id: {
              type: "string",
              pattern: "^[a-z]{3}$",
              example: "yor",
            },
            name: { type: "string", minLength: 1 },
            nameProvenance: {
              type: "string",
              enum: ["sourced", "derived"],
            },
            isoCode639_3: {
              type: "string",
              pattern: "^[a-z]{3}$",
              example: "yor",
            },
            glottocode: { type: ["string", "null"], example: "yoru1245" },
            nameEn: { type: ["string", "null"], example: "Yoruba" },
            alternateNames: {
              type: "array",
              items: { type: "string", minLength: 1 },
            },
            spellingAliases: {
              type: "array",
              items: { type: "string", minLength: 1 },
            },
            dialects: {
              type: "array",
              items: { type: "string", minLength: 1 },
            },
            family: {
              type: "object",
              properties: {
                id: { type: "string", minLength: 1 },
                name: { type: "string", minLength: 1 },
              },
              required: ["id", "name"],
            },
            speakingPeoples: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", minLength: 1 },
                  name: { type: "string", minLength: 1 },
                },
                required: ["id", "name"],
              },
            },
            vehicularRole: { type: ["string", "null"] },
            vitalityStatus: {
              type: ["object", "null"],
              properties: {
                status: { type: "string", minLength: 1 },
                scale: { type: "string", minLength: 1 },
                asOf: { type: "integer", minimum: 1 },
              },
              required: ["status", "scale", "asOf"],
            },
            sources: {
              type: "array",
              items: { $ref: "#/components/schemas/LanguageSourceV2" },
            },
            nameHistory: {
              $ref: "#/components/schemas/NameHistoryV2",
            },
          },
          required: [
            "id",
            "name",
            "nameProvenance",
            "isoCode639_3",
            "glottocode",
            "nameEn",
            "alternateNames",
            "spellingAliases",
            "dialects",
            "family",
            "speakingPeoples",
            "vehicularRole",
            "vitalityStatus",
            "sources",
          ],
        },
        PatronymeV2: {
          type: "object",
          description:
            "A name (patronyme) — DEC-038's fifth dimension of the atlas. Bearer entries are a narrow allow-listed summary; no code path takes a family name and returns an ethnic origin for a named living person (DEC-040).",
          properties: {
            id: {
              type: "string",
              pattern: "^PAT_[A-Z0-9_]+$",
              example: "PAT_KEITA",
            },
            nameMain: { type: "string", minLength: 1 },
            nameSystem: {
              type: "string",
              enum: [
                "clan_name",
                "non_hereditary_patronymic",
                "nisba",
                "praise_name",
                "totemic_clan",
                "hereditary_family_name",
              ],
            },
            casteOrSocialFunction: { type: ["string", "null"] },
            nameHistory: {
              $ref: "#/components/schemas/NameHistoryV2",
            },
            content: {
              type: "object",
              description:
                "Opaque passthrough of the name's remaining DEC-039 fields, forwarded as-is pending ETNI-1460's strict per-subtype shape.",
            },
            associatedPeoples: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", minLength: 1 },
                  nameMain: { type: "string", minLength: 1 },
                  autonym: { type: ["string", "null"] },
                  slug: { type: "string", minLength: 1 },
                },
                required: ["id", "nameMain", "autonym", "slug"],
              },
            },
            associatedCountries: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", minLength: 1 },
                  nameFr: { type: "string", minLength: 1 },
                },
                required: ["id", "nameFr"],
              },
            },
            bearers: {
              type: "array",
              description:
                "Narrow allow-listed summary — id, fullName, roleCategory only (DEC-040).",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", minLength: 1 },
                  fullName: { type: "string", minLength: 1 },
                  roleCategory: { type: "string", minLength: 1 },
                },
                required: ["id", "fullName", "roleCategory"],
              },
            },
            namedBearers: {
              type: "array",
              description:
                "Bearers the atlas can only name, because no person record exists for them — they carry a name and a status, never an id, a role or a biography, which is why they are a separate list and not a `bearers` entry with empty fields. Only a bearer the atlas records as dead is served: a family name is an ethnic marker, so publishing a living one would publish their ethnic origin (DEC-040, RGPD art. 9).",
              items: {
                type: "object",
                properties: {
                  displayName: {
                    type: "string",
                    minLength: 1,
                    example: "Arisekola Alao",
                  },
                  status: { type: "string", enum: ["deceased"] },
                },
                required: ["displayName", "status"],
              },
            },
            alliances: {
              type: "array",
              description:
                "Names this name is allied with (joking-kinship pacts such as sanankuya), in the dossier's own order. The target is resolved to its name so a client never has to print a raw PAT_ id; allianceType is the attested term, or null when the dossier records the pact without naming it.",
              items: {
                type: "object",
                properties: {
                  targetId: {
                    type: "string",
                    pattern: "^PAT_[A-Z0-9_]+$",
                    example: "PAT_COULIBALY",
                  },
                  targetNameMain: { type: "string", example: "Coulibaly" },
                  allianceType: {
                    type: ["string", "null"],
                    example: "sanankuya",
                  },
                },
                required: ["targetId", "targetNameMain", "allianceType"],
              },
            },
          },
          required: [
            "id",
            "nameMain",
            "nameSystem",
            "casteOrSocialFunction",
            "content",
            "associatedPeoples",
            "associatedCountries",
            "bearers",
            "namedBearers",
            "alliances",
          ],
        },
        Error: {
          type: "object",
          properties: {
            error: {
              type: "string",
              example: "Resource not found",
            },
          },
        },
        // -----------------------------------------------------------------
        // Module #0 — Source Transparency Fabric (ETNI-29)
        // -----------------------------------------------------------------
        ApiResponseMeta: {
          type: "object",
          description:
            "Envelope meta block for Module #0 responses. Always carries license + attribution (AR8). Optionally includes pagination, confidence score, and pinned-version URL.",
          properties: {
            license: { type: "string", example: "CC-BY-SA-4.0" },
            attribution: {
              type: "string",
              example: "EthniAfrica — ethniafrica.com",
            },
            confidence: {
              type: ["number", "null"],
              example: 73,
              description: "Score 0–100 if applicable",
            },
            pinned_url: {
              type: ["string", "null"],
              example: "https://ethniafrica.com/peuples/yoruba@v4",
            },
            pagination: {
              $ref: "#/components/schemas/PaginationMeta",
            },
            translation: {
              oneOf: [
                { $ref: "#/components/schemas/TranslationProvenance" },
                { type: "null" },
              ],
              description:
                "No longer emitted: translation of the fiches was retired and every record is served as authored, in French. Kept declared so existing clients are not broken.",
            },
          },
          required: ["license", "attribution"],
        },
        TranslationProvenance: {
          type: "object",
          description:
            "How the served record was translated (REQ-142). A separate axis from source tier and source_kind; never alters the confidence score.",
          properties: {
            kind: {
              type: "string",
              enum: ["human", "machine_reviewed", "machine"],
            },
            translatedAt: { type: "string", format: "date-time" },
            reviewedBy: { type: ["string", "null"] },
            stale: {
              type: "boolean",
              description:
                "The authored text changed on a served field since the translation was produced.",
            },
          },
          required: ["kind", "translatedAt", "reviewedBy", "stale"],
        },
        ApiErrorEntry: {
          type: "object",
          description:
            "Error taxonomy entry returned inside the envelope `errors[]` array.",
          properties: {
            code: {
              type: "string",
              enum: [
                "ILLEGAL_TRANSITION",
                "INTERNAL_ERROR",
                "INVALID_PARAM",
                "NOT_FOUND",
                "RATE_LIMITED",
                "SEMANTIC_ERROR",
                "UNAUTHENTICATED",
                "UNAUTHORIZED",
                "UNAVAILABLE",
                "VALIDATION_ERROR",
              ],
              example: "NOT_FOUND",
            },
            message: { type: "string", example: "Source not found" },
            field: {
              type: ["string", "null"],
              description:
                "Field path that triggered the error (validation only)",
            },
          },
          required: ["code", "message"],
        },
        ApiErrorEnvelope: {
          type: "object",
          description: "Envelope returned on any non-2xx Module #0 response.",
          properties: {
            data: { type: "null" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              minItems: 1,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PeoplesListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/PeopleV2" },
            },
            meta: {
              allOf: [
                { $ref: "#/components/schemas/ApiResponseMeta" },
                { required: ["pagination"] },
              ],
            },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PatronymeLinkV2: {
          type: "object",
          description:
            "A name as a fiche lists it — enough to name it and to link to its dossier.",
          properties: {
            id: {
              type: "string",
              pattern: "^PAT_[A-Z0-9_]+$",
              example: "PAT_KEITA",
            },
            nameMain: { type: "string", example: "Keïta" },
            nameSystem: {
              type: "string",
              enum: [
                "clan_name",
                "non_hereditary_patronymic",
                "nisba",
                "praise_name",
                "totemic_clan",
                "hereditary_family_name",
              ],
            },
          },
          required: ["id", "nameMain", "nameSystem"],
        },
        PatronymeReachV2: {
          allOf: [
            { $ref: "#/components/schemas/PatronymeLinkV2" },
            {
              type: "object",
              properties: {
                viaPeoples: {
                  type: "array",
                  description:
                    "The peoples of this country that bear the name. They are what makes the entry reach rather than attestation, and what lets a reader audit the inference.",
                  items: {
                    type: "object",
                    properties: {
                      id: { type: "string", example: "PPL_ZENATA" },
                      nameMain: { type: "string", example: "Zénètes" },
                    },
                    required: ["id", "nameMain"],
                  },
                },
              },
              required: ["viaPeoples"],
            },
          ],
        },
        CountryPatronymesV2: {
          type: "object",
          description:
            "The two name routes a country answers along, kept apart. They assert different things and neither contains the other — measured on the published fiches, 2 countries are reachable only directly and 6 only through their peoples. Summing them publishes an inference under the heading of a sourced fact.",
          properties: {
            attested: {
              type: "array",
              description:
                "Names a source attests in this country (afrik_patronyme_countries).",
              items: { $ref: "#/components/schemas/PatronymeLinkV2" },
            },
            borneByPeoples: {
              type: "array",
              description:
                "Names borne by this country's peoples that are not attested here. The reader is told where the bearers live, not where the name is recorded.",
              items: { $ref: "#/components/schemas/PatronymeReachV2" },
            },
          },
          required: ["attested", "borneByPeoples"],
        },
        PeopleDetailV2: {
          allOf: [
            { $ref: "#/components/schemas/PeopleV2" },
            {
              type: "object",
              properties: {
                patronymes: {
                  type: "array",
                  description:
                    "The names this people bears. Distinct from the ethnonym dossier at /peoples/{id}/names, which holds what the people is called. An empty array is the ordinary state of the fiches, not an omission.",
                  items: { $ref: "#/components/schemas/PatronymeLinkV2" },
                },
              },
              required: ["patronymes"],
            },
          ],
        },
        CountryDetailV2: {
          allOf: [
            { $ref: "#/components/schemas/CountryV2" },
            {
              type: "object",
              properties: {
                patronymes: {
                  $ref: "#/components/schemas/CountryPatronymesV2",
                },
              },
              required: ["patronymes"],
            },
          ],
        },
        PeopleDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PeopleDetailV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        CountriesListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/CountryV2" },
            },
            meta: {
              allOf: [
                { $ref: "#/components/schemas/ApiResponseMeta" },
                { required: ["pagination"] },
              ],
            },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        CountryDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/CountryDetailV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        LanguageFamiliesListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/LanguageFamilyV2" },
            },
            meta: {
              allOf: [
                { $ref: "#/components/schemas/ApiResponseMeta" },
                { required: ["pagination"] },
              ],
            },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        DossierReadingV2: {
          type: "object",
          description:
            "One reading of the chapter's subject. Comparative readings are optional; when present, both stances are published.",
          properties: {
            stance: { type: "string", enum: ["official", "counter"] },
            label: { type: "string" },
            body: { type: "string" },
            sourceRefs: {
              type: "array",
              items: { type: "string" },
              minItems: 1,
              description: "Keys into the dossier's own sources array.",
            },
          },
          required: ["stance", "label", "body", "sourceRefs"],
        },
        DossierChapterV2: {
          type: "object",
          properties: {
            chapterKey: { type: "string" },
            ordinal: { type: "integer" },
            title: { type: "string" },
            question: { type: "string" },
            standfirst: { type: "string" },
            body: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  sourceRefs: { type: "array", items: { type: "string" } },
                },
                required: ["text", "sourceRefs"],
              },
            },
            illustration: {
              type: ["object", "null"],
              description:
                "Credits for the chapter's document. Where the licence requires attribution, author and licenceUrl are both present.",
              properties: {
                src: { type: "string" },
                alt: { type: "string" },
                caption: { type: "string" },
                author: { type: ["string", "null"] },
                licence: { type: "string" },
                licenceUrl: { type: ["string", "null"] },
                filePage: { type: ["string", "null"] },
                year: { type: ["string", "null"] },
              },
              required: ["src", "alt", "caption", "licence"],
            },
            readings: {
              type: "array",
              items: { $ref: "#/components/schemas/DossierReadingV2" },
              minItems: 0,
            },
            figures: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  figureKey: { type: "string" },
                  label: { type: "string" },
                  value: { type: "string" },
                  year: { type: "integer" },
                  note: { type: ["string", "null"] },
                  sourceRefs: { type: "array", items: { type: "string" } },
                },
                required: ["figureKey", "label", "value", "year", "sourceRefs"],
              },
            },
          },
          required: [
            "chapterKey",
            "ordinal",
            "title",
            "question",
            "standfirst",
            "body",
            "illustration",
            "readings",
            "figures",
          ],
        },
        DossierV2: {
          type: "object",
          properties: {
            id: { type: "string", example: "DOS_PROPORTIONS" },
            vertical: { type: "string", enum: [...DOSSIER_VERTICALS] },
            slug: { type: "string", example: "proportions" },
            publishedOn: { type: "string", format: "date" },
            title: { type: "string" },
            question: { type: "string" },
            standfirst: { type: "string" },
            thesis: {
              type: "object",
              properties: {
                stepLabel: { type: "string" },
                heading: { type: "string" },
                figures: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      figureKey: { type: "string" },
                      value: { type: "string" },
                      claim: { type: "string" },
                      provenance: { type: "string" },
                      year: { type: "integer" },
                      sourceRefs: { type: "array", items: { type: "string" } },
                    },
                    required: [
                      "figureKey",
                      "value",
                      "claim",
                      "provenance",
                      "year",
                      "sourceRefs",
                    ],
                  },
                },
              },
              required: ["stepLabel", "heading", "figures"],
            },
            chapters: {
              type: "array",
              items: { $ref: "#/components/schemas/DossierChapterV2" },
            },
            sources: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  sourceKey: { type: "string" },
                  title: { type: "string" },
                  url: { type: ["string", "null"] },
                  tier: {
                    type: "string",
                    enum: ["official", "referenced", "unverified"],
                  },
                  source_kind: { type: "string" },
                  publicationYear: { type: "integer" },
                  notes: { type: "string" },
                },
                required: ["sourceKey", "title", "url", "tier"],
              },
            },
            gaps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  fieldPath: { type: "string" },
                  reason: { type: "string" },
                },
                required: ["fieldPath", "reason"],
              },
            },
          },
          required: [
            "id",
            "vertical",
            "slug",
            "publishedOn",
            "title",
            "question",
            "standfirst",
            "thesis",
            "chapters",
            "sources",
            "gaps",
          ],
        },
        DossierSummaryV2: {
          type: "object",
          properties: {
            id: { type: "string" },
            vertical: { type: "string", enum: [...DOSSIER_VERTICALS] },
            slug: { type: "string" },
            publishedOn: { type: "string", format: "date" },
            title: { type: "string" },
            question: { type: "string" },
            standfirst: { type: "string" },
            chapterCount: { type: "integer" },
            sourceCount: { type: "integer" },
          },
          required: [
            "id",
            "vertical",
            "slug",
            "publishedOn",
            "title",
            "question",
            "standfirst",
            "chapterCount",
            "sourceCount",
          ],
        },
        DossierDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/DossierV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        DossierIndexEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/DossierSummaryV2" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        LanguageFamilyDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/LanguageFamilyV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        LanguageDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/LanguageV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PatronymeDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PatronymeV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        ApiKeyIssueEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "object",
              properties: {
                key: {
                  type: "string",
                  description: "Raw API key, shown only once.",
                },
                tier: { type: "string", const: "public" },
                note: { type: "string" },
              },
              required: ["key", "tier", "note"],
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        Source: {
          type: "object",
          description:
            "Canonical bibliographic entry. Structured fields are nullable only during the lossless legacy-citation compatibility boundary.",
          properties: {
            id: { type: "string", format: "uuid" },
            sourceKey: {
              type: ["string", "null"],
              description:
                "Stable source key. Null only for legacy entries awaiting review.",
            },
            sourceKind: {
              type: ["string", "null"],
              enum: [
                "intergovernmental",
                "government",
                "official_statistics",
                "linguistic_reference",
                "academic",
                "community",
                "repository",
                "archive",
                "discovery",
                "ai_generated",
                "unknown",
                null,
              ],
            },
            tier: {
              type: ["string", "null"],
              enum: ["official", "referenced", "unverified", null],
              description:
                "Authority the source carries. Null means the citation has not been tiered yet.",
            },
            identifiers: {
              type: ["object", "null"],
              additionalProperties: { type: "string" },
              description:
                "Bibliographic or archival identifiers such as ISBN, DOI, catalogue, or call number.",
            },
            title: { type: "string" },
            url: { type: ["string", "null"] },
            pinnedUrl: {
              type: ["string", "null"],
              deprecated: true,
              description:
                "Always null: no column backs this field. Kept because removing a published property is a breaking change, and null before reads the same as absent after.",
            },
            year: { type: ["integer", "null"] },
            author: { type: ["string", "null"] },
            publisher: { type: ["string", "null"] },
            resolvable: {
              type: ["boolean", "null"],
              deprecated: true,
              description:
                "Always null: the nightly link check writes a log file, not a column. Kept for the same reason as pinnedUrl.",
            },
            lastVerifiedAt: {
              type: ["string", "null"],
              format: "date-time",
              description:
                "When a human last verified the source. Read from `verified_at`.",
            },
            notes: {
              type: ["string", "null"],
              description:
                "Why the source carries the tier it carries — the catalogue entry, domain rule, or citation form the tier was read from.",
            },
            page: {
              type: ["string", "null"],
              description:
                "Locator inside the work, when the citation named one.",
            },
            addedAt: {
              type: ["string", "null"],
              format: "date-time",
            },
            policy: {
              type: "object",
              properties: {
                key: { type: "string" },
                tier: {
                  type: "string",
                  enum: ["official", "referenced", "unverified"],
                },
                sourceKind: { type: "string" },
              },
              required: ["key", "tier", "sourceKind"],
            },
          },
          required: ["id", "title", "policy"],
        },
        SourceResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/Source" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        SourceListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/Source" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        // -----------------------------------------------------------------
        // Reference library (ETNI-667)
        // -----------------------------------------------------------------
        ReferenceSource: {
          type: "object",
          description:
            "Structured bibliographic reference returned by the contributor reference library.",
          properties: {
            id: { type: "string", format: "uuid" },
            source_key: { type: "string", maxLength: 160 },
            title: { type: "string", maxLength: 1000 },
            author: { type: "string" },
            year: { type: "integer", minimum: 1000, maximum: 9999 },
            source_kind: {
              type: "string",
              enum: [
                "intergovernmental",
                "government",
                "official_statistics",
                "linguistic_reference",
                "academic",
                "community",
                "repository",
                "archive",
              ],
            },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified"],
            },
            identifiers: {
              type: "object",
              additionalProperties: { type: "string" },
            },
            publisher: { type: ["string", "null"] },
            url: { type: ["string", "null"], format: "uri" },
          },
          required: [
            "id",
            "source_key",
            "title",
            "author",
            "year",
            "source_kind",
            "tier",
            "identifiers",
            "publisher",
            "url",
          ],
        },
        ReferenceCreateInput: {
          type: "object",
          properties: {
            source_key: { type: "string", minLength: 1, maxLength: 160 },
            title: { type: "string", minLength: 1, maxLength: 1000 },
            authors: {
              type: "array",
              minItems: 1,
              maxItems: 20,
              items: { type: "string", minLength: 1, maxLength: 300 },
            },
            publication_year: {
              type: "integer",
              minimum: 1000,
              maximum: 9999,
            },
            source_kind: { $ref: "#/components/schemas/ReferenceSourceKind" },
            tier: {
              type: "string",
              enum: ["official", "referenced", "unverified"],
            },
            identifiers: {
              type: "object",
              additionalProperties: { type: "string", maxLength: 300 },
              default: {},
            },
            publisher: { type: ["string", "null"], maxLength: 500 },
            url: { type: ["string", "null"], format: "uri" },
          },
          required: [
            "source_key",
            "title",
            "authors",
            "publication_year",
            "source_kind",
            "tier",
          ],
        },
        ReferenceSourceKind: {
          type: "string",
          enum: [
            "intergovernmental",
            "government",
            "official_statistics",
            "linguistic_reference",
            "academic",
            "community",
            "repository",
            "archive",
          ],
        },
        ReferenceCreateResult: {
          type: "object",
          properties: {
            source: { $ref: "#/components/schemas/ReferenceSource" },
            created: {
              type: "boolean",
              description:
                "True when a new source was created; false when an existing matching source was returned.",
            },
          },
          required: ["source", "created"],
        },
        AssertionReferenceCreateInput: {
          type: "object",
          properties: {
            assertion_id: { type: "string", format: "uuid" },
            source_id: { type: "string", format: "uuid" },
            locator_type: {
              type: "string",
              enum: ["page", "folio", "section", "timestamp"],
            },
            locator_value: { type: "string", minLength: 1, maxLength: 500 },
          },
          required: [
            "assertion_id",
            "source_id",
            "locator_type",
            "locator_value",
          ],
        },
        AssertionReference: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            assertion_id: { type: "string", format: "uuid" },
            source_id: { type: "string", format: "uuid" },
            locator_type: {
              type: "string",
              enum: ["page", "folio", "section", "timestamp"],
            },
            locator_value: { type: "string" },
            review_status: {
              type: "string",
              enum: ["verified", "review_required"],
            },
          },
          required: [
            "id",
            "assertion_id",
            "source_id",
            "locator_type",
            "locator_value",
            "review_status",
          ],
        },
        ReferenceWorkingAssetCreateInput: {
          type: "object",
          description:
            "Multipart private working-asset upload. The submitted file is write-only and never returned by this API.",
          properties: {
            sourceId: { type: "string", format: "uuid" },
            assetKind: { type: "string", enum: ["scan", "ocr"] },
            file: {
              type: "string",
              format: "binary",
              writeOnly: true,
              description: "Private scan or OCR asset to store.",
            },
          },
          required: ["sourceId", "assetKind", "file"],
        },
        PrivateReferenceWorkingAsset: {
          type: "object",
          description:
            "Metadata for a private working asset. Responses intentionally omit binary content, bucket identifiers, and storage object or location paths; this endpoint does not grant asset retrieval access.",
          properties: {
            id: { type: "string", format: "uuid" },
            sourceId: { type: "string", format: "uuid" },
            assetKind: { type: "string", enum: ["scan", "ocr"] },
            filename: { type: "string" },
            contentType: { type: "string" },
            byteSize: { type: "integer", minimum: 1, maximum: 26214400 },
            rightsStatus: {
              type: "string",
              enum: ["private"],
              description: "The asset remains private to the working library.",
            },
            createdAt: { type: "string", format: "date-time" },
          },
          required: [
            "id",
            "sourceId",
            "assetKind",
            "filename",
            "contentType",
            "byteSize",
            "rightsStatus",
            "createdAt",
          ],
        },
        ReferenceSearchResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/ReferenceSource" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        ReferenceCreateResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/ReferenceCreateResult" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        AssertionReferenceCreateResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/AssertionReference" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PrivateReferenceWorkingAssetResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PrivateReferenceWorkingAsset" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        OralNarrative: {
          type: "object",
          description:
            "A public, rights-cleared oral narrative, reviewed or not yet reviewed (reviewed narratives are listed first). This representation intentionally excludes transcripts, media locators, collector details, carrier references, reviewer identity, and withheld narrator names.",
          properties: {
            id: { type: "string", format: "uuid" },
            narrativeCode: { type: "string", example: "ORL_YORUBA_MEMORY_001" },
            narratorDisplayName: { type: ["string", "null"] },
            community: { type: "string" },
            languageCode: { type: "string", example: "yor" },
            narrativeKind: {
              type: "string",
              enum: ["tradition", "testimony", "memory", "story"],
            },
            summary: { type: ["string", "null"] },
            variantOf: { type: ["string", "null"], format: "uuid" },
            reviewed: {
              type: "boolean",
              description:
                "Whether the narrative has been reviewed. An unreviewed narrative is shown labelled as not yet reviewed.",
            },
          },
          required: [
            "id",
            "narrativeCode",
            "narratorDisplayName",
            "community",
            "languageCode",
            "narrativeKind",
            "summary",
            "variantOf",
            "reviewed",
          ],
        },
        OralNarrativeListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/OralNarrative" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        Media: {
          type: "object",
          description:
            "A media credit (author, licence URI, source page) attached to a fiche. Carries no binary media content or image URL — matching an actual image to a fiche is a separate, manually-curated step (ETNI-1412).",
          properties: {
            id: { type: "string", format: "uuid" },
            entityType: {
              type: "string",
              enum: ["language_family", "language", "people", "country"],
            },
            entityId: { type: "string", example: "PPL_SHONA" },
            author: { type: ["string", "null"] },
            licenceUri: {
              type: "string",
              format: "uri",
              example: "https://creativecommons.org/licenses/by-sa/4.0/",
            },
            sourcePageUrl: { type: ["string", "null"], format: "uri" },
            period: { type: ["string", "null"] },
            depictionTiming: {
              type: "string",
              enum: ["contemporary", "reconstitution"],
            },
          },
          required: [
            "id",
            "entityType",
            "entityId",
            "author",
            "licenceUri",
            "sourcePageUrl",
            "period",
            "depictionTiming",
          ],
        },
        MediaListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/Media" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        ConfidenceRecord: {
          type: "object",
          description:
            "Pre-computed confidence record for a Module #1 fiche. Populated by the `recompute_confidence(entity_type, entity_id)` Postgres function.",
          properties: {
            entityType: {
              type: "string",
              enum: ["people", "language-family"],
            },
            entityId: { type: "string", example: "PPL_SHONA" },
            score: {
              type: ["number", "null"],
              minimum: 0,
              maximum: 100,
              example: 73,
            },
            sourceCount: { type: "integer", minimum: 0 },
            avgSourceQuality: {
              type: ["number", "null"],
              minimum: 0,
              maximum: 1,
            },
            lastHumanAuditAt: {
              type: ["string", "null"],
              format: "date-time",
            },
            openFlagCount: { type: "integer", minimum: 0 },
            recomputedAt: {
              type: ["string", "null"],
              format: "date-time",
            },
          },
          required: ["entityType", "entityId", "sourceCount", "openFlagCount"],
        },
        ConfidenceResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/ConfidenceRecord" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        ProvenanceCensus: {
          type: "object",
          description:
            "How many of a fiche's assertions rest on each source standing, each assertion counted once under the standing of its strongest source. Deliberately not a score: an aggregate over chapters of unequal provenance describes none of them, so no field here averages anything. `assertionCount` is always the sum of the four standings; an assertion citing no source is excluded rather than given a bucket.",
          properties: {
            entityType: {
              type: "string",
              enum: ["people", "country", "language", "language-family"],
            },
            entityId: { type: "string", example: "CIV" },
            assertionCount: { type: "integer", minimum: 0, example: 21 },
            standings: {
              type: "object",
              description:
                "One count per value of the published source scale. `needs_review` is a transitional marker, not a fourth tier, and it also covers a source row the database left untiered.",
              properties: {
                official: { type: "integer", minimum: 0, example: 4 },
                referenced: { type: "integer", minimum: 0, example: 11 },
                unverified: { type: "integer", minimum: 0, example: 4 },
                needs_review: { type: "integer", minimum: 0, example: 2 },
              },
              required: [
                "official",
                "referenced",
                "unverified",
                "needs_review",
              ],
            },
            lastHumanAuditAt: {
              type: ["string", "null"],
              format: "date-time",
            },
          },
          required: [
            "entityType",
            "entityId",
            "assertionCount",
            "standings",
            "lastHumanAuditAt",
          ],
        },
        ProvenanceCensusResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/ProvenanceCensus" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        // -----------------------------------------------------------------
        // Epic 13 — Colonization & Resistances: fragmentation (FR85)
        // -----------------------------------------------------------------
        ColonialOrigin: {
          type: "object",
          description:
            "Present only once the colonial-borders dataset (Story 13.3) documents the pair (NFR31 — additive, optional).",
          properties: {
            layerId: { type: "string" },
            sourceIds: { type: "array", items: { type: "string" } },
          },
          required: ["layerId", "sourceIds"],
        },
        FragmentationBorderPair: {
          type: "object",
          properties: {
            a: { type: "string", example: "GHA" },
            b: { type: "string", example: "TGO" },
            colonialOrigin: { $ref: "#/components/schemas/ColonialOrigin" },
          },
          required: ["a", "b"],
        },
        FragmentationCountry: {
          type: "object",
          properties: {
            iso3: { type: "string", example: "GHA" },
            nameFr: { type: "string", example: "Ghana" },
            populationShare: {
              type: "number",
              minimum: 0,
              maximum: 1,
              example: 0.62,
            },
            assertionId: {
              type: ["string", "null"],
              description:
                "Backing assertion id, null when no per-field assertion exists yet for this fiche (bulk-migrated data predates the contribution workflow).",
            },
          },
          required: ["iso3", "nameFr", "populationShare", "assertionId"],
        },
        PeopleFragmentation: {
          type: "object",
          description:
            "Derived strictly from afrik_people_countries + content.demography.distributionByCountry — no data foundation of its own (Epic 13).",
          properties: {
            peopleId: { type: "string", example: "PPL_EWE" },
            autonym: { type: ["string", "null"] },
            exonym: { type: ["string", "null"] },
            countryCount: { type: "integer", minimum: 2 },
            countries: {
              type: "array",
              items: { $ref: "#/components/schemas/FragmentationCountry" },
            },
            borderPairs: {
              type: "array",
              items: { $ref: "#/components/schemas/FragmentationBorderPair" },
            },
          },
          required: [
            "peopleId",
            "autonym",
            "exonym",
            "countryCount",
            "countries",
            "borderPairs",
          ],
        },
        PeopleFragmentationResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PeopleFragmentation" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 11 — Hidden Links Graph: relations (Story 11.7, ETNI-508)
        // -----------------------------------------------------------------
        RelationNeighbor: {
          type: "object",
          properties: {
            id: { type: "string", example: "PPL_EWE" },
            nameMain: { type: "string" },
            languageFamilyId: { type: "string", example: "FLG_KWA" },
            selfAppellation: {
              type: "string",
              description:
                "The name the people gives itself (content.appellations.selfAppellation), verbatim. Omitted when the fiche records none.",
              example: "Eʋeawó (les gens Ewe), Eʋe",
            },
          },
          required: ["id", "nameMain", "languageFamilyId"],
        },
        RelationPeriod: {
          type: "object",
          properties: {
            startYear: { type: ["integer", "null"] },
            endYear: { type: ["integer", "null"] },
            label: { type: "string" },
          },
          required: ["startYear", "endYear", "label"],
        },
        RelationConfidence: {
          type: ["object", "null"],
          properties: {
            score: { type: "number", minimum: 0, maximum: 100 },
            sourceCount: { type: ["integer", "null"], minimum: 0 },
          },
          required: ["score", "sourceCount"],
        },
        SourcedRelationItem: {
          type: "object",
          description:
            "Sourced (never derived) relation, from the perspective of the ego people (Story 11.7).",
          properties: {
            relationId: { type: "string", example: "REL_SONINKE_MANDE_TRADE" },
            type: {
              type: "string",
              enum: ["migratory", "commercial", "religious"],
            },
            direction: {
              type: "string",
              enum: ["a_to_b", "b_to_a", "bidirectional"],
            },
            otherPeople: { $ref: "#/components/schemas/RelationNeighbor" },
            period: { $ref: "#/components/schemas/RelationPeriod" },
            description: { type: "string" },
            confidence: { $ref: "#/components/schemas/RelationConfidence" },
          },
          required: [
            "relationId",
            "type",
            "direction",
            "otherPeople",
            "period",
            "description",
            "confidence",
          ],
        },
        DerivedRelationItem: {
          type: "object",
          description:
            "Read-time-computed linguistic link (FR73) — structurally distinct from a sourced relation, never a flag on a shared shape.",
          properties: {
            type: { type: "string", enum: ["linguistic"] },
            derived: { type: "boolean", enum: [true] },
            basis: { type: "string", enum: ["sharedLanguageFamily"] },
            languageFamilyId: { type: "string", example: "FLG_KWA" },
            otherPeople: { $ref: "#/components/schemas/RelationNeighbor" },
          },
          required: [
            "type",
            "derived",
            "basis",
            "languageFamilyId",
            "otherPeople",
          ],
        },
        EgoNetwork: {
          type: "object",
          properties: {
            peopleId: { type: "string", example: "PPL_EWE" },
            sourced: {
              type: "array",
              items: { $ref: "#/components/schemas/SourcedRelationItem" },
            },
            derived: {
              type: "array",
              items: { $ref: "#/components/schemas/DerivedRelationItem" },
            },
          },
          required: ["peopleId", "sourced", "derived"],
        },
        EgoNetworkResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/EgoNetwork" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        RelationSourceRef: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            url: { type: ["string", "null"] },
            tier: {
              type: ["string", "null"],
              enum: ["official", "referenced", "unverified", null],
            },
            sourceKind: {
              type: ["string", "null"],
              enum: [...SOURCE_KINDS, null],
              description:
                "What kind of work the source is (provenance, orthogonal to tier). Null or absent when none is recorded.",
            },
          },
          required: ["id", "title", "url", "tier"],
        },
        RelationRecord: {
          type: "object",
          description:
            "Non-ego-centered relation record — both sides exposed directly (peopleIdA/peopleIdB) rather than as a single neighbor (Story 11.7).",
          properties: {
            id: { type: "string", example: "REL_SONINKE_MANDE_TRADE" },
            relationType: {
              type: "string",
              enum: ["migratory", "commercial", "religious"],
            },
            peopleIdA: { type: "string", example: "PPL_SONINKE" },
            peopleIdB: { type: "string", example: "PPL_MANDE" },
            direction: {
              type: "string",
              enum: ["a_to_b", "b_to_a", "bidirectional"],
            },
            period: { $ref: "#/components/schemas/RelationPeriod" },
            description: { type: "string" },
            sources: {
              type: "array",
              items: { $ref: "#/components/schemas/RelationSourceRef" },
            },
            confidence: { $ref: "#/components/schemas/RelationConfidence" },
          },
          required: [
            "id",
            "relationType",
            "peopleIdA",
            "peopleIdB",
            "direction",
            "period",
            "description",
            "sources",
            "confidence",
          ],
        },
        RelationListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/RelationRecord" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        RelationDetailResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/RelationRecord" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 12 — Migrations timeline (FR83, Story 12.5, ETNI-518)
        // -----------------------------------------------------------------
        GeoJSONGeometry: {
          type: "object",
          description:
            "Schematic (corridor-level) GeoJSON geometry — never a claim of precise historical borders.",
          properties: {
            type: {
              type: "string",
              enum: ["LineString", "MultiLineString", "Polygon"],
            },
            coordinates: {
              type: "array",
              description:
                "Nesting depth depends on `type` ([lon, lat] pairs for LineString; arrays thereof for MultiLineString/Polygon).",
            },
          },
          required: ["type", "coordinates"],
        },
        MigrationTimeRange: {
          type: "object",
          properties: {
            startYear: {
              type: "integer",
              description:
                "Astronomical year integer; negative values are BCE.",
              example: -3000,
            },
            endYear: { type: "integer", example: -1500 },
            datingNote: { type: ["string", "null"] },
          },
          required: ["startYear", "endYear", "datingNote"],
        },
        MigrationPeopleRef: {
          type: "object",
          properties: {
            id: { type: "string", example: "PPL_KONGO" },
            nameMain: { type: "string" },
            role: { type: ["string", "null"], example: "destination" },
          },
          required: ["id", "nameMain", "role"],
        },
        MigrationSourceRef: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            url: { type: ["string", "null"] },
            tier: {
              type: ["string", "null"],
              enum: ["official", "referenced", "unverified", null],
            },
            sourceKind: {
              type: ["string", "null"],
              enum: [...SOURCE_KINDS, null],
              description:
                "What kind of work the source is (provenance, orthogonal to tier). Null or absent when none is recorded.",
            },
          },
          required: ["id", "title", "url", "tier"],
        },
        MigrationEventSummary: {
          type: "object",
          description:
            "List-view migration event — no geometry (AR18 payload-size discipline).",
          properties: {
            id: { type: "string", example: "MGR_BANTU_HOMELAND_DISPERSAL" },
            nameMain: { type: "string" },
            migrationGroup: {
              type: ["string", "null"],
              example: "bantu-expansion",
            },
            eventType: {
              type: "string",
              enum: [
                "expansion",
                "trade_route",
                "forced_displacement",
                "pastoral_movement",
                // Epic 13 (ETNI-530) — colonization event types (FR87, FR89).
                "fragmentation",
                "displacement",
                "imposed_name",
                "resistance",
              ],
            },
            classificationStatus: {
              type: "string",
              enum: [
                "consensual",
                "contested",
                "colonial-legacy",
                "reconstructive",
              ],
            },
            timeRange: { $ref: "#/components/schemas/MigrationTimeRange" },
            summary: { type: "string" },
          },
          required: [
            "id",
            "nameMain",
            "migrationGroup",
            "eventType",
            "classificationStatus",
            "timeRange",
            "summary",
          ],
        },
        MigrationEventDetail: {
          type: "object",
          description:
            "Detail-view migration event, incl. geometry, narrative, peoples and sources.",
          allOf: [
            { $ref: "#/components/schemas/MigrationEventSummary" },
            {
              type: "object",
              properties: {
                geometry: { $ref: "#/components/schemas/GeoJSONGeometry" },
                narrative: { type: "string" },
                debate: { type: ["string", "null"] },
                peoples: {
                  type: "array",
                  items: { $ref: "#/components/schemas/MigrationPeopleRef" },
                },
                sources: {
                  type: "array",
                  items: { $ref: "#/components/schemas/MigrationSourceRef" },
                },
              },
              required: [
                "geometry",
                "narrative",
                "debate",
                "peoples",
                "sources",
              ],
            },
          ],
        },
        MigrationListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/MigrationEventSummary" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        MigrationDetailResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/MigrationEventDetail" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 8 — Names Atlas: people names dossier (FR53-FR58, Story 8.6)
        // -----------------------------------------------------------------
        NameRecordSource: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            url: { type: ["string", "null"] },
            year: { type: ["integer", "null"] },
            tier: {
              type: ["string", "null"],
              enum: ["official", "referenced", "unverified", null],
            },
          },
          required: ["id", "title", "url", "year", "tier"],
        },
        NameRecordImposition: {
          type: "object",
          description:
            "Imposed-name context. Present whenever any of its four fields carries data — including contemporaryUsage on non-imposed endonyms (the illustrative dossier shape), so this is not gated on imposedBy alone.",
          properties: {
            imposedBy: { type: ["string", "null"] },
            impositionPeriod: { type: ["string", "null"] },
            whyProblematic: { type: ["string", "null"] },
            contemporaryUsage: { type: ["string", "null"] },
          },
          required: [
            "imposedBy",
            "impositionPeriod",
            "whyProblematic",
            "contemporaryUsage",
          ],
        },
        NameRecordConfidence: {
          type: "object",
          properties: {
            score: { type: "number" },
            recomputedAt: { type: ["string", "null"] },
          },
          required: ["score", "recomputedAt"],
        },
        NameRecord: {
          type: "object",
          description:
            "One name entry in a people's names dossier (endonym, exonym, historical spelling, or surname), with per-record sources and the people's confidence score (AR17 batched, not per-record queries).",
          properties: {
            id: { type: "string", example: "nr-endonym-1" },
            nameText: { type: "string", example: "Jieng" },
            nameType: {
              type: "string",
              enum: ["endonym", "exonym", "historical_spelling", "surname"],
            },
            languageOfOrigin: { type: ["string", "null"], example: "din" },
            meaning: { type: ["string", "null"] },
            periodLabel: { type: ["string", "null"] },
            imposition: {
              oneOf: [
                { $ref: "#/components/schemas/NameRecordImposition" },
                { type: "null" },
              ],
            },
            assertionId: { type: "string" },
            sources: {
              type: "array",
              items: { $ref: "#/components/schemas/NameRecordSource" },
            },
            confidence: {
              oneOf: [
                { $ref: "#/components/schemas/NameRecordConfidence" },
                { type: "null" },
              ],
            },
            attestations: {
              type: "array",
              description:
                "The form's history (REQ-189): every time it was written down, by whom, with the source at a printed page. Empty when no attestation is recorded.",
              items: { $ref: "#/components/schemas/NameAttestation" },
            },
            shortLine: {
              type: ["string", "null"],
              description:
                "One sentence a reader understands without context (REQ-191), at most 120 characters.",
            },
            namedBy: {
              type: ["string", "null"],
              description:
                "Who gave the form: a people or an authority, never an author. Null for a self-name.",
              example: "Hausa",
            },
            originDebated: { type: "boolean" },
            usedIn: {
              type: "array",
              items: { type: "string" },
              example: ["eng"],
            },
            pronunciation: {
              oneOf: [
                { $ref: "#/components/schemas/NamePronunciation" },
                { type: "null" },
              ],
            },
          },
          required: [
            "id",
            "nameText",
            "nameType",
            "languageOfOrigin",
            "meaning",
            "periodLabel",
            "imposition",
            "assertionId",
            "sources",
            "confidence",
            "attestations",
            "shortLine",
            "namedBy",
            "originDebated",
            "usedIn",
            "pronunciation",
          ],
        },
        NamePronunciation: {
          type: "object",
          description:
            "How the self-name is said (REQ-191): a respelling in the site's language, an optional recording with the speaker's consent, and its source.",
          properties: {
            respelling: { type: "string", example: "fool-beh" },
            audio: {
              oneOf: [
                {
                  type: "object",
                  properties: {
                    url: { type: "string" },
                    consent: { type: "string" },
                  },
                  required: ["url", "consent"],
                },
                { type: "null" },
              ],
            },
            source: {
              type: "object",
              properties: {
                title: { type: "string" },
                author: { type: "string" },
                year: { type: "integer" },
                url: { type: "string" },
                tier: { type: "string" },
                page: { type: "string" },
              },
              required: ["title", "author", "year", "url", "tier"],
            },
          },
          required: ["respelling", "audio", "source"],
        },
        NameAttestation: {
          type: "object",
          properties: {
            formAsWritten: { type: "string", example: "Fulbe" },
            year: { type: ["integer", "null"], example: 1352 },
            periodLabel: { type: ["string", "null"], example: "14th century" },
            attestedBy: { type: "string", example: "Ibn Battuta" },
            source: {
              type: "object",
              properties: {
                title: { type: "string" },
                author: { type: "string" },
                year: { type: "integer" },
                url: { type: "string" },
                tier: { type: "string" },
                page: { type: "string", example: "p. 192" },
              },
              required: ["title", "author", "year", "url", "tier", "page"],
            },
          },
          required: [
            "formAsWritten",
            "year",
            "periodLabel",
            "attestedBy",
            "source",
          ],
        },
        PeopleNamesDossier: {
          type: "object",
          properties: {
            peopleId: { type: "string", example: "PPL_DINKA" },
            autonym: { type: ["string", "null"] },
            names: {
              type: "array",
              items: { $ref: "#/components/schemas/NameRecord" },
            },
          },
          required: ["peopleId", "autonym", "names"],
        },
        PeopleNamesDossierResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PeopleNamesDossier" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 7 — Language family tree branch (FR48, NFR3)
        // -----------------------------------------------------------------
        FamilyTreeBranchNode: {
          type: "object",
          properties: {
            id: { type: "string", example: "PPL_BAKONGO" },
            nameMain: { type: "string", example: "Bakongo" },
            classificationStatus: {
              type: ["string", "null"],
              enum: [
                "consensual",
                "contested",
                "colonial-legacy",
                "reconstructive",
                null,
              ],
            },
          },
          required: ["id", "nameMain", "classificationStatus"],
        },
        LanguageFamilyTreeBranchResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/FamilyTreeBranchNode" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 7 — Classification tree skeleton (FR48, FR33)
        // -----------------------------------------------------------------
        FamilyTreeBranch: {
          type: "object",
          properties: {
            iso639_3: { type: "string", example: "swa" },
            name: { type: "string", example: "Swahili" },
            peopleCount: { type: "integer", minimum: 0, example: 3 },
          },
          required: ["iso639_3", "name", "peopleCount"],
        },
        FamilyTreeSkeletonFamily: {
          type: "object",
          description:
            "Lightweight family header for the tree skeleton. Deliberately omits the full editorial `content` JSONB (see LanguageFamilyV2) to keep the skeleton payload small (ETNI-463 AC3: ≤ 15 KB for the largest family).",
          properties: {
            id: {
              type: "string",
              description: "Identifiant FLG_*",
              example: "FLG_BANTU",
            },
            nameFr: { type: "string", example: "Bantou" },
            nameEn: { type: "string", example: "Bantu" },
            classificationStatus: {
              type: ["string", "null"],
              enum: [
                "consensual",
                "contested",
                "colonial-legacy",
                "reconstructive",
                null,
              ],
            },
          },
          required: ["id", "nameFr"],
        },
        LanguageFamilyTree: {
          type: "object",
          description:
            "Classification tree skeleton: the family's languages (branches) with linked-people counts, plus peoples in the family not linked to any of its languages.",
          properties: {
            family: { $ref: "#/components/schemas/FamilyTreeSkeletonFamily" },
            branches: {
              type: "array",
              items: { $ref: "#/components/schemas/FamilyTreeBranch" },
            },
            branchProvenance: {
              type: "string",
              enum: ["language-corpus", "people-fiches"],
              description:
                "Which source produced `branches`: the language fiches, or a reconstruction from the ISO codes the people fiches declare. `afrik_languages` now holds 748 rows in recette, but coverage still varies by family, so `people-fiches` remains a common fallback.",
            },
            declaredBranches: {
              type: "array",
              description:
                "Branch names the family fiche states in `generalInfo.branches`. No field ties a people to one of them, so they are a declared register rather than parents in the tree.",
              items: { type: "string" },
              example: ["Atlantique central", "Peul-Sérère"],
            },
            unlinkedPeopleCount: { type: "integer", minimum: 0, example: 1 },
          },
          required: [
            "family",
            "branches",
            "branchProvenance",
            "declaredBranches",
            "unlinkedPeopleCount",
          ],
        },
        LanguageFamilyTreeResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/LanguageFamilyTree" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 3 — Pinned-version URLs (ETNI-51)
        // -----------------------------------------------------------------
        PeopleRevisionItem: {
          type: "object",
          description:
            "A single published revision in the people revision history list.",
          properties: {
            version: {
              type: "integer",
              minimum: 1,
              example: 3,
              description: "Monotonically increasing publication version",
            },
            published_at: {
              type: ["string", "null"],
              format: "date-time",
              example: "2026-05-21T10:00:00.000Z",
            },
            moderator_pseudonym: {
              type: ["string", "null"],
              example: "mod-aaaabbbb",
              description:
                "Privacy-preserving pseudonym derived from the moderator's internal id",
            },
            reason: {
              type: ["string", "null"],
              example: "Demographics update",
            },
            pinned_url: {
              type: "string",
              example: "/api/v2/peoples/PPL_YORUBA/versions/3",
              description:
                "Stable URL for this pinned version (AR14). Cache-Control: s-maxage=31536000, immutable.",
            },
          },
          required: ["version", "pinned_url"],
        },
        CursorPaginationMeta: {
          type: "object",
          description: "Cursor-based pagination meta (no offset).",
          properties: {
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 100,
              example: 20,
            },
            next_cursor: {
              type: ["integer", "null"],
              example: 4,
              description:
                "Version to pass as ?cursor= on the next request. Null when no more pages.",
            },
          },
          required: ["limit", "next_cursor"],
        },
        PeopleRevisionListMeta: {
          type: "object",
          properties: {
            license: { type: "string", example: "CC-BY-SA-4.0" },
            attribution: {
              type: "string",
              example: "EthniAfrica — ethniafrica.com",
            },
            pagination: { $ref: "#/components/schemas/CursorPaginationMeta" },
          },
          required: ["license", "attribution", "pagination"],
        },
        PeopleRevisionListResponse: {
          type: "object",
          description:
            "Cursor-paginated list of published revisions ordered by version DESC.",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/PeopleRevisionItem" },
            },
            meta: { $ref: "#/components/schemas/PeopleRevisionListMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        PeopleVersionSnapshotResponse: {
          type: "object",
          description:
            "Full published snapshot at a pinned version. Data is read from the immutable revision record, never from the live entity (AR14). Response is permanently cacheable (AR18).",
          properties: {
            data: {
              type: "object",
              description:
                "Full denormalised entity state as stored at publication time (snapshot_jsonb)",
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        DoctrineEntry: {
          type: "object",
          description: "Editorial-doctrine row (MDX source stored in DB).",
          properties: {
            slug: {
              type: "string",
              enum: [
                "review_policy",
                "naming_convention",
                "ai_disclosure",
                "license_attribution",
              ],
            },
            title: { type: "string" },
            mdxSource: { type: "string" },
            version: { type: "integer", minimum: 1 },
            publishedAt: {
              type: ["string", "null"],
              format: "date-time",
            },
          },
          required: ["slug", "title", "mdxSource", "version"],
        },
        DoctrineResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/DoctrineEntry" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
        },
        // -----------------------------------------------------------------
        // Epic 3 — Revisions feed (ETNI-52)
        // -----------------------------------------------------------------
        FeedRevisionItem: {
          type: "object",
          description:
            "A single published revision entry in the cross-entity revisions feed.",
          properties: {
            entity_type: {
              type: "string",
              enum: ["people", "country", "languageFamily"],
              example: "people",
            },
            entity_id: {
              type: "string",
              example: "PPL_YORUBA",
              description:
                "Stable entity identifier (PPL_*, FLG_*, ISO 3166-1 alpha-3)",
            },
            slug: {
              type: "string",
              example: "ppl_yoruba",
              description: "URL-friendly lowercase form of entity_id",
            },
            version: {
              type: "integer",
              minimum: 1,
              example: 3,
              description: "Monotonically increasing publication version",
            },
            published_at: {
              type: ["string", "null"],
              format: "date-time",
              example: "2026-05-21T12:00:00.000Z",
            },
            pinned_url: {
              type: "string",
              example: "/api/v2/peoples/PPL_YORUBA/versions/3",
              description: "Stable pinned-version URL (AR14)",
            },
            summary: {
              type: ["string", "null"],
              example: "Demographics update",
              description: "Editorial reason for the revision, if provided",
            },
          },
          required: [
            "entity_type",
            "entity_id",
            "slug",
            "version",
            "pinned_url",
          ],
        },
        FeedCursorPaginationMeta: {
          type: "object",
          description: "Cursor-based pagination meta for the revisions feed.",
          properties: {
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 100,
              example: 20,
            },
            next_cursor: {
              type: ["string", "null"],
              example: "MjAyNi0wNS0yMVQxMjowMDowMC4wMDB...",
              description:
                "Opaque base64url cursor. Pass as ?cursor= on the next request. Null when no more pages.",
            },
          },
          required: ["limit", "next_cursor"],
        },
        FeedRevisionListMeta: {
          type: "object",
          properties: {
            license: { type: "string", example: "CC-BY-SA-4.0" },
            attribution: {
              type: "string",
              example: "EthniAfrica — ethniafrica.com",
            },
            pagination: {
              $ref: "#/components/schemas/FeedCursorPaginationMeta",
            },
          },
          required: ["license", "attribution", "pagination"],
        },
        FeedRevisionListResponse: {
          type: "object",
          description:
            "Cursor-paginated list of published revisions across all entity types (JSON format).",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/FeedRevisionItem" },
            },
            meta: { $ref: "#/components/schemas/FeedRevisionListMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 3 — Contributor flags (ETNI-62)
        // -----------------------------------------------------------------
        FlagKind: {
          type: "string",
          enum: [
            "inaccurate",
            "missing-source",
            "broken-url",
            "offensive",
            "correction-proposal",
            "other",
            // A proposal for content the corpus does not hold yet, so it is the
            // one kind that may carry no target — see migration 081.
            "contribution",
          ],
          example: "inaccurate",
        },
        FlagStatus: {
          type: "string",
          enum: [
            "open",
            "under_review",
            "accepted",
            "rejected",
            "withdrawn",
            "duplicate",
          ],
          example: "open",
        },
        FlagCreateInput: {
          type: "object",
          required: [
            "target_type",
            "target_id",
            "flag_kind",
            "reason_text",
            "antibot",
          ],
          properties: {
            target_type: {
              type: "string",
              example: "people",
              description:
                "AFRIK entity type (people, country, language, language_family)",
            },
            target_id: {
              type: "string",
              example: "PPL_YORUBA",
              description:
                "Stable AFRIK identifier of the entity being flagged",
            },
            target_field_path: {
              type: "string",
              example: "demographics.population",
              description: "Optional dotted path to the disputed field",
            },
            flag_kind: {
              $ref: "#/components/schemas/FlagKind",
            },
            reason_text: {
              type: "string",
              minLength: 10,
              maxLength: 2000,
              example: "Population figure appears outdated vs. 2024 census.",
            },
            reporter_email: {
              type: "string",
              format: "email",
              maxLength: 320,
              example: "lectrice@example.org",
              description:
                "Optional address. The flag is created either way but stays private (moderation only) until an address is confirmed. When one is given, a sign-in link is e-mailed to it; following it confirms the address, publishes this flag (the link names it, and no other) and opens the reader's account. Only a confirmed address ever receives the moderation decision. Never published, and never returned by any endpoint.",
            },
            age_confirmed: {
              type: "boolean",
              description:
                "Required, and true, whenever reporter_email is given: a confirmed address opens a public reader account, open from fifteen. A request with an address and without this is refused with 400.",
            },
            block_key: {
              type: "string",
              example: "people:PPL_YORUBA:naming",
              description:
                "Makes the flag a block comment (REQ-212). `{subject}:{id}:{section}`, subject in people, country, language, language_family, patronyme, place, search-query; section in naming, origin, what, where, sources, culture, history, verdict. Anchored to the data, so the same block on another page shares its comments.",
            },
            display_name: {
              type: "string",
              minLength: 1,
              maxLength: 40,
              example: "Amina",
              description:
                "Optional pseudonym shown with the comment. Without one the comment reads as written by « Un lecteur ».",
            },
            knowledge_basis: {
              type: "string",
              enum: ["family", "language", "reading", "other"],
              description:
                "Optional answer to « how do you know this ». Deliberately says nothing about origin or membership.",
            },
            language: {
              type: "string",
              enum: ["fr"],
              default: "fr",
              description:
                "Locale used for reporter verification and moderation-decision e-mails. French is the only one published; missing or other values fail closed to French.",
            },
            counter_source_url: {
              type: "string",
              format: "uri",
              example: "https://example.org/census/2024",
            },
            counter_source_citation: {
              type: "string",
              maxLength: 2000,
              example: "National Statistics Office, 2024 census, table 12.",
            },
            proposed_rewrite: {
              type: "string",
              maxLength: 5000,
              example: "Update the population figure using the 2024 census.",
            },
            antibot: {
              type: "object",
              writeOnly: true,
              required: [
                "salt",
                "nonce",
                "difficultyBits",
                "expiresAt",
                "signature",
              ],
              description:
                "A solved proof-of-work challenge, obtained from GET /v2/antibot/challenge. Single-use and short-lived. Nothing in it identifies the caller.",
              properties: {
                salt: { type: "string", example: "9f2c1ab4d7e60358" },
                nonce: { type: "string", example: "418209" },
                difficultyBits: { type: "integer", example: 20 },
                expiresAt: { type: "integer", example: 1788080000000 },
                signature: { type: "string", example: "3b1f…" },
              },
            },
            elapsedMs: {
              type: "integer",
              writeOnly: true,
              example: 18400,
              description:
                "Milliseconds the form was open before submission. A submission faster than a person could have written it is refused.",
            },
          },
          example: {
            target_type: "people",
            target_id: "PPL_YORUBA",
            target_field_path: "demographics.population",
            flag_kind: "inaccurate",
            reason_text:
              "Population figure appears outdated compared with the latest census.",
            counter_source_url: "https://example.org/census/2024",
            counter_source_citation:
              "National Statistics Office, 2024 census, table 12.",
            proposed_rewrite:
              "Update the population figure using the 2024 census.",
            language: "fr",
            antibot: {
              salt: "9f2c1ab4d7e60358",
              nonce: "418209",
              difficultyBits: 20,
              expiresAt: 1788080000000,
              signature: "3b1f…",
            },
            elapsedMs: 18400,
          },
        },
        FlagCreated: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "9c81ca0d-ae45-4f08-8f53-2ac0a9673abd",
            },
            public_slug: {
              type: "string",
              example: "flag-7kq3m2",
            },
            status: { $ref: "#/components/schemas/FlagStatus" },
            created_at: {
              type: "string",
              format: "date-time",
              example: "2026-07-24T10:15:30.000Z",
            },
          },
          required: ["id", "public_slug", "status", "created_at"],
          example: {
            id: "9c81ca0d-ae45-4f08-8f53-2ac0a9673abd",
            public_slug: "flag-7kq3m2",
            status: "open",
            created_at: "2026-07-24T10:15:30.000Z",
          },
        },
        PublicFlag: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "9c81ca0d-ae45-4f08-8f53-2ac0a9673abd",
            },
            public_slug: { type: "string", example: "flag-7kq3m2" },
            target_type: {
              type: ["string", "null"],
              example: "people",
            },
            target_id: {
              type: ["string", "null"],
              example: "PPL_YORUBA",
            },
            target_field_path: {
              type: ["string", "null"],
              example: "demographics.population",
            },
            assertion_id: {
              type: ["string", "null"],
              format: "uuid",
              example: null,
            },
            flag_kind: { $ref: "#/components/schemas/FlagKind" },
            reason_text: {
              type: ["string", "null"],
              example:
                "Population figure appears outdated compared with the latest census.",
            },
            counter_source_url: {
              type: ["string", "null"],
              format: "uri",
              example: "https://example.org/census/2024",
            },
            counter_source_citation: {
              type: ["string", "null"],
              example: "National Statistics Office, 2024 census, table 12.",
            },
            proposed_rewrite: {
              type: ["string", "null"],
              example: "Update the population figure using the 2024 census.",
            },
            contributor_id: {
              type: ["string", "null"],
              format: "uuid",
              example: "bdbb6b42-3890-4c80-ac96-f732908d17c7",
            },
            severity: {
              type: ["string", "null"],
              enum: ["low", "medium", "high", "critical", null],
              example: null,
            },
            auto_generated: { type: "boolean", example: false },
            status: { $ref: "#/components/schemas/FlagStatus" },
            created_at: {
              type: "string",
              format: "date-time",
              example: "2026-07-24T10:15:30.000Z",
            },
            updated_at: {
              type: ["string", "null"],
              format: "date-time",
              example: "2026-07-24T11:00:00.000Z",
            },
            resolved_at: {
              type: ["string", "null"],
              format: "date-time",
              example: null,
            },
            moderator_notes: {
              type: ["string", "null"],
              description:
                "The moderator's answer on a decided report. Required by the moderation charter on accepted, rejected and duplicate.",
              example: null,
            },
            remediation_state: {
              type: ["string", "null"],
              enum: [
                "not_started",
                "in_progress",
                "published",
                "not_applicable",
                null,
              ],
              description:
                "What changed in the published fiches, separately from what the moderators thought of the report. Written by the publication of a correction, never by a moderator decision. NULL while the report is open or under review.",
              example: null,
            },
            remediation_published_at: {
              type: ["string", "null"],
              format: "date-time",
              description:
                "When the correction reached the published fiches. Never null when remediation_state is published.",
              example: null,
            },
            remediation_summary: {
              type: ["string", "null"],
              description:
                "One reader-facing sentence naming what changed, shown verbatim on the public report page.",
              example: null,
            },
          },
          required: [
            "id",
            "public_slug",
            "target_type",
            "target_id",
            "target_field_path",
            "assertion_id",
            "flag_kind",
            "reason_text",
            "counter_source_url",
            "counter_source_citation",
            "proposed_rewrite",
            "contributor_id",
            "severity",
            "auto_generated",
            "status",
            "created_at",
            "updated_at",
            "resolved_at",
            "moderator_notes",
            "remediation_state",
            "remediation_published_at",
            "remediation_summary",
          ],
          example: {
            id: "9c81ca0d-ae45-4f08-8f53-2ac0a9673abd",
            public_slug: "flag-7kq3m2",
            target_type: "people",
            target_id: "PPL_YORUBA",
            target_field_path: "demographics.population",
            assertion_id: null,
            flag_kind: "inaccurate",
            reason_text:
              "Population figure appears outdated compared with the latest census.",
            counter_source_url: "https://example.org/census/2024",
            counter_source_citation:
              "National Statistics Office, 2024 census, table 12.",
            proposed_rewrite:
              "Update the population figure using the 2024 census.",
            contributor_id: "bdbb6b42-3890-4c80-ac96-f732908d17c7",
            severity: null,
            auto_generated: false,
            status: "open",
            created_at: "2026-07-24T10:15:30.000Z",
            updated_at: "2026-07-24T11:00:00.000Z",
            resolved_at: null,
            moderator_notes: null,
            remediation_state: null,
            remediation_published_at: null,
            remediation_summary: null,
          },
        },
        FlagCursorPaginationMeta: {
          type: "object",
          description: "Opaque cursor pagination for the public flags list.",
          properties: {
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 100,
              default: 20,
              example: 20,
            },
            next_cursor: {
              type: ["string", "null"],
              example: "MjAyNi0wNy0yNFQxMDoxNTozMC4wMDBafDljODFjYTBk",
              description:
                "Opaque cursor to pass unchanged as ?cursor=. Null when no more pages remain.",
            },
          },
          required: ["limit", "next_cursor"],
        },
        FlagListMeta: {
          type: "object",
          properties: {
            license: { type: "string", example: "CC-BY-SA-4.0" },
            attribution: {
              type: "string",
              example: "EthniAfrica — ethniafrica.com",
            },
            pagination: {
              $ref: "#/components/schemas/FlagCursorPaginationMeta",
            },
          },
          required: ["license", "attribution", "pagination"],
        },
        // Block comments (REQ-212, ARCH-032)
        CommentReply: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "4f1c2b9e-8a7d-4c3b-9e21-6d5f0a1b2c3d",
            },
            body: { type: "string", example: "Merci, je confirme." },
            display_name: {
              type: ["string", "null"],
              example: "Amina",
              description: "The author's pseudonym; null reads « Un lecteur ».",
            },
            is_moderation: {
              type: "boolean",
              description:
                "Signed by the site as its moderation, not by a person.",
            },
            created_at: {
              type: "string",
              format: "date-time",
              example: "2026-11-18T11:00:00.000Z",
            },
          },
          required: [
            "id",
            "body",
            "display_name",
            "is_moderation",
            "created_at",
          ],
        },
        CommentThread: {
          type: "object",
          description:
            "A published, visible comment and its visible replies. Carries no address, no account id and no field path.",
          properties: {
            id: {
              type: "string",
              format: "uuid",
              example: "9c81ca0d-ae45-4f08-8f53-2ac0a9673abd",
            },
            public_slug: { type: "string", example: "flag-7kq3m2" },
            flag_kind: { $ref: "#/components/schemas/FlagKind" },
            body: { type: ["string", "null"], example: "On dit aussi Fulɓe." },
            counter_source_url: { type: ["string", "null"], format: "uri" },
            counter_source_citation: { type: ["string", "null"] },
            proposed_rewrite: { type: ["string", "null"] },
            knowledge_basis: {
              type: ["string", "null"],
              enum: ["family", "language", "reading", "other", null],
            },
            status: { $ref: "#/components/schemas/FlagStatus" },
            remediation_state: {
              type: ["string", "null"],
              enum: [
                "not_started",
                "in_progress",
                "published",
                "not_applicable",
                null,
              ],
            },
            display_name: {
              type: ["string", "null"],
              example: "Amina",
              description: "The author's pseudonym; null reads « Un lecteur ».",
            },
            created_at: {
              type: "string",
              format: "date-time",
              example: "2026-11-18T10:00:00.000Z",
            },
            replies: {
              type: "array",
              items: { $ref: "#/components/schemas/CommentReply" },
            },
          },
          required: [
            "id",
            "public_slug",
            "flag_kind",
            "body",
            "counter_source_url",
            "counter_source_citation",
            "proposed_rewrite",
            "knowledge_basis",
            "status",
            "remediation_state",
            "display_name",
            "created_at",
            "replies",
          ],
        },
        BlockComments: {
          type: "object",
          properties: {
            block_key: { type: "string", example: "people:PPL_YORUBA:naming" },
            count: {
              type: "integer",
              minimum: 0,
              description:
                "Visible comments on the block; replies not counted.",
            },
            threads: {
              type: "array",
              items: { $ref: "#/components/schemas/CommentThread" },
            },
            corrected_at: {
              type: ["string", "null"],
              format: "date-time",
              description:
                "Latest remediation_published_at of an accepted flag on this block: when the information shown was last corrected.",
            },
          },
          required: ["block_key", "count", "threads", "corrected_at"],
        },
        CommentListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/BlockComments" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        CommentReplyCreateInput: {
          type: "object",
          required: ["body"],
          properties: {
            body: {
              type: "string",
              minLength: 1,
              maxLength: 5000,
              example: "Merci, je confirme.",
            },
            display_name: {
              type: "string",
              minLength: 1,
              maxLength: 40,
              example: "Amina",
            },
          },
        },
        CommentReplyResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/CommentReply" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        CommentReportInput: {
          type: "object",
          required: ["antibot"],
          properties: {
            antibot: {
              type: "object",
              writeOnly: true,
              required: [
                "salt",
                "nonce",
                "difficultyBits",
                "expiresAt",
                "signature",
              ],
              description:
                "A solved proof-of-work challenge from GET /v2/antibot/challenge, as on FlagCreateInput.",
              properties: {
                salt: { type: "string", example: "9f2c1ab4d7e60358" },
                nonce: { type: "string", example: "418209" },
                difficultyBits: { type: "integer", example: 20 },
                expiresAt: { type: "integer", example: 1788080000000 },
                signature: { type: "string", example: "3b1f…" },
              },
            },
          },
        },
        CommentReportResponse: {
          type: "object",
          properties: {
            data: {
              type: "object",
              properties: { received: { type: "boolean", enum: [true] } },
              required: ["received"],
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        FlagCreatedResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/FlagCreated" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        FlagListResponse: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/PublicFlag" },
            },
            meta: { $ref: "#/components/schemas/FlagListMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        FlagDetailResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PublicFlag" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        FlagAuditEntry: {
          type: "object",
          description:
            "One recorded step in a report's life. It names the role that acted and the level it was authorised at, never the person: a register has to establish that a decision was taken and at what level of authorisation, and a public register backed by an internal console has no reason to go further.",
          properties: {
            event: {
              type: "string",
              enum: [
                "received",
                "under_review",
                "accepted",
                "rejected",
                "duplicate",
                "withdrawn",
                "revision_linked",
              ],
              example: "accepted",
            },
            occurredAt: {
              type: "string",
              format: "date-time",
              description:
                "When the step was recorded. The console renders it in UTC, so a moderation timeline reads the same from every time zone.",
              example: "2026-09-16T08:02:00.000Z",
            },
            actorRole: {
              type: "string",
              enum: ["reader", "moderator"],
              example: "moderator",
            },
            authorisationLevel: {
              type: ["string", "null"],
              enum: ["admin", null],
              description:
                "The level the actor held, or null for a reader. The moderation allowlist is flat, so `admin` is the only level the console grants.",
              example: "admin",
            },
          },
          required: ["event", "occurredAt", "actorRole", "authorisationLevel"],
        },
        FlagAuditTrail: {
          type: "object",
          properties: {
            publicSlug: { type: "string", example: "00EZK83QDV" },
            entries: {
              type: "array",
              description:
                "Oldest first. The first entry is the report's arrival, credited to a reader.",
              items: { $ref: "#/components/schemas/FlagAuditEntry" },
            },
          },
          required: ["publicSlug", "entries"],
        },
        FlagAuditTrailResponse: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/FlagAuditTrail" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // Epic 10 — Smart Quiz (FR65/FR66, Story 10.7, ETNI-496)
        // -----------------------------------------------------------------
        QuizScopeOption: {
          type: "object",
          description:
            "One track a session can be drawn from. `playable` is false when the track cannot fill a session of eight — it is still listed, and still counted, rather than hidden.",
          properties: {
            id: { type: "string", example: "GHA" },
            labelFr: { type: "string", example: "Ghana" },
            activeQuestionCount: { type: "integer", minimum: 0 },
            playable: { type: "boolean" },
            playableThemeIds: {
              type: "array",
              items: { type: "string" },
              description:
                "The themes this track can fill a session of, in the picker's order. A theme absent from the list cannot be crossed with this track — `?pays=GHA&theme=…` naming an omitted theme answers 422.",
              example: ["noms", "langues", "croyances"],
            },
          },
          required: [
            "id",
            "labelFr",
            "activeQuestionCount",
            "playable",
            "playableThemeIds",
          ],
        },
        QuizThemeOption: {
          type: "object",
          description:
            "One domain of content a session can be narrowed to, counted across all the published fiches.",
          properties: {
            id: {
              type: "string",
              enum: [
                "noms",
                "langues",
                "parente-linguistique",
                "territoire",
                "rites-et-culture",
                "croyances",
                "royaumes-et-histoire",
                "organisation",
                "migrations",
              ],
            },
            labelFr: { type: "string", example: "Croyances" },
            activeQuestionCount: { type: "integer", minimum: 0 },
            playable: { type: "boolean" },
          },
          required: ["id", "labelFr", "activeQuestionCount", "playable"],
        },
        QuizScopesData: {
          type: "object",
          description: "GET /v2/quiz/scopes result data.",
          properties: {
            countries: {
              type: "array",
              items: { $ref: "#/components/schemas/QuizScopeOption" },
            },
            families: {
              type: "array",
              items: { $ref: "#/components/schemas/QuizScopeOption" },
            },
            themes: {
              type: "array",
              items: { $ref: "#/components/schemas/QuizThemeOption" },
            },
            mixed: { $ref: "#/components/schemas/QuizScopeOption" },
            random: { $ref: "#/components/schemas/QuizScopeOption" },
          },
          required: ["countries", "families", "mixed", "random"],
        },
        QuizScopesResponse: {
          type: "object",
          description: "Module #0 envelope for /v2/quiz/scopes (ETNI-496)",
          properties: {
            data: { $ref: "#/components/schemas/QuizScopesData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        QuizScope: {
          type: "object",
          description: "The track the returned session was drawn from.",
          properties: {
            kind: {
              type: "string",
              enum: ["country", "family", "mixed", "random"],
            },
            entityId: { type: ["string", "null"], example: "GHA" },
            labelFr: { type: "string", example: "Ghana" },
          },
          required: ["kind", "entityId", "labelFr"],
        },
        QuizSourceRef: {
          type: "object",
          description:
            "The single highest-tier resolvable source backing the question's assertion (official or referenced, FR65 gate).",
          properties: {
            title: { type: "string" },
            year: { type: ["integer", "null"] },
            tier: {
              type: ["string", "null"],
              enum: ["official", "referenced", "unverified", null],
            },
            url: { type: ["string", "null"] },
            sourceKind: {
              type: ["string", "null"],
              enum: [...SOURCE_KINDS, null],
              description:
                "What kind of work the source is. Absent or null when the source records none.",
            },
          },
          required: ["title", "year", "tier", "url"],
        },
        QuizEntityLink: {
          type: "object",
          description:
            "The AFRIK entity the question's field value is drawn from.",
          properties: {
            type: { type: "string", enum: ["people", "country"] },
            id: { type: "string", example: "PPL_SHONA" },
            slug: { type: "string", example: "PPL_SHONA" },
            autonym: { type: ["string", "null"] },
            exonym: { type: ["string", "null"] },
          },
          required: ["type", "id", "slug", "autonym", "exonym"],
        },
        QuizOptionValue: {
          description:
            "A plain string for non-name fields, or a structured autonym/exonym name.",
          oneOf: [
            { type: "string" },
            {
              type: "object",
              properties: {
                autonym: { type: "string" },
                exonym: { type: "string" },
              },
              required: ["autonym"],
            },
          ],
        },
        QuizSessionQuestion: {
          type: "object",
          description:
            "One session question. The answer key ships in the payload (correctOption, explanationFr, source) — reveal is client-side.",
          properties: {
            id: { type: "string", format: "uuid" },
            templateId: {
              type: "string",
              description:
                "T1-T4 ask about an atomic fiche field; T6-T11 quote a prose rubric of a people and ask which people it belongs to; T12 asks which of a people's exonyms is contested; T13-T18 do the same over countries. Kept in step with QUIZ_TEMPLATE_IDS by openapiV2 contract tests — the enum had gone stale twice.",
              enum: [
                "T1",
                "T2",
                "T3",
                "T4",
                "T6",
                "T7",
                "T8",
                "T9",
                "T10",
                "T11",
                "T12",
                "T13",
                "T14",
                "T15",
                "T16",
                "T17",
                "T18",
              ],
            },
            promptFr: { type: "string" },
            stimulusFr: {
              type: ["string", "null"],
              description:
                "Verbatim fiche prose shown above the stem, on the templates whose answer is the subject. Null elsewhere.",
            },
            optionsFr: {
              type: "array",
              minItems: 4,
              maxItems: 4,
              items: { $ref: "#/components/schemas/QuizOptionValue" },
            },
            correctOption: { type: "integer", minimum: 0, maximum: 3 },
            explanationFr: { type: "string" },
            source: { $ref: "#/components/schemas/QuizSourceRef" },
            assertionId: { type: "string", format: "uuid" },
            entity: { $ref: "#/components/schemas/QuizEntityLink" },
          },
          required: [
            "id",
            "templateId",
            "promptFr",
            "stimulusFr",
            "optionsFr",
            "correctOption",
            "explanationFr",
            "source",
            "assertionId",
            "entity",
          ],
        },
        QuizSessionData: {
          type: "object",
          description:
            "GET /v2/quiz/session result data. Questions arrive in the order they are meant to be played: ascending difficulty band, except under `mode=aleatoire`.",
          properties: {
            scope: { $ref: "#/components/schemas/QuizScope" },
            questions: {
              type: "array",
              items: { $ref: "#/components/schemas/QuizSessionQuestion" },
            },
          },
          required: ["scope", "questions"],
        },
        QuizSessionResponse: {
          type: "object",
          description: "Module #0 envelope for /v2/quiz/session (ETNI-496)",
          properties: {
            data: { $ref: "#/components/schemas/QuizSessionData" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
            },
          },
          required: ["data", "meta", "errors"],
        },
        // -----------------------------------------------------------------
        // API key self-service management (ETNI-81)
        // -----------------------------------------------------------------
        ApiKeySummary: {
          type: "object",
          description:
            "One of the caller's own API keys. Never carries the raw key or its hash.",
          properties: {
            id: { type: "string", format: "uuid" },
            label: { type: ["string", "null"] },
            tier: { type: "string", enum: ["public", "partner", "admin"] },
            active: { type: "boolean" },
            key_prefix: { type: ["string", "null"] },
            created_at: { type: "string", format: "date-time" },
            last_used_at: {
              type: ["string", "null"],
              format: "date-time",
            },
            expires_at: {
              type: ["string", "null"],
              format: "date-time",
            },
            revoked_at: {
              type: ["string", "null"],
              format: "date-time",
            },
          },
          required: [
            "id",
            "label",
            "tier",
            "active",
            "key_prefix",
            "created_at",
            "last_used_at",
            "expires_at",
            "revoked_at",
          ],
        },
        ApiKeyCreated: {
          type: "object",
          description:
            "Response to a successful key creation. `key` is the raw key — shown only in this response, never retrievable again.",
          allOf: [
            { $ref: "#/components/schemas/ApiKeySummary" },
            {
              type: "object",
              properties: {
                key: { type: "string" },
              },
              required: ["key"],
            },
          ],
        },
        PlaceSummaryV2: {
          type: "object",
          description: "One row of the place list (REQ-196).",
          properties: {
            id: { type: "string", example: "LOC_YAMOUSSOUKRO" },
            placeType: {
              type: "string",
              enum: ["ville", "region", "site-historique", "autre"],
            },
            nameMain: { type: "string", example: "Yamoussoukro" },
            countryId: {
              type: ["string", "null"],
              example: "CIV",
              description:
                "The place's country when it lies in one; null for a region that spans several (read countryIds).",
            },
            countryIds: {
              type: "array",
              items: { type: "string" },
              example: ["CIV"],
              description:
                "Every country the place lies in, in the fiche's order: one for a town, several for a region such as the Sahara.",
            },
          },
          required: ["id", "placeType", "nameMain", "countryId", "countryIds"],
        },
        PlaceV2: {
          type: "object",
          description:
            "A place fiche (REQ-196). `names` lists every name the place answers to — its filed name, then each nameText of its nameHistory — with no form promoted over another; `nameHistory` tells where each comes from.",
          properties: {
            id: { type: "string", example: "LOC_YAMOUSSOUKRO" },
            placeType: {
              type: "string",
              enum: ["ville", "region", "site-historique", "autre"],
            },
            nameMain: { type: "string", example: "Yamoussoukro" },
            names: {
              type: "array",
              items: { type: "string" },
              example: ["Yamoussoukro", "N'Gokro"],
            },
            summary: { type: "string" },
            country: {
              type: ["object", "null"],
              description:
                "The place's country when it lies in one; null for a region that spans several (read countries).",
              properties: {
                id: { type: "string", example: "CIV" },
                name: { type: ["string", "null"] },
              },
              required: ["id", "name"],
            },
            countries: {
              type: "array",
              description:
                "Every country the place lies in, in the fiche's order: one for a town, several for a region such as the Sahara.",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", example: "CIV" },
                  name: { type: ["string", "null"] },
                },
                required: ["id", "name"],
              },
            },
            associatedPeoples: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  name: { type: ["string", "null"] },
                  relation: { type: ["string", "null"] },
                },
                required: ["id", "name", "relation"],
              },
            },
            gaps: { type: "array", items: { type: "object" } },
            sources: { type: "array", items: { type: "object" } },
            nameHistory: {
              oneOf: [
                { $ref: "#/components/schemas/NameHistoryV2" },
                { type: "null" },
              ],
            },
          },
          required: [
            "id",
            "placeType",
            "nameMain",
            "names",
            "summary",
            "country",
            "countries",
            "associatedPeoples",
            "gaps",
            "sources",
            "nameHistory",
          ],
        },
        PlaceSearchHitV2: {
          type: "object",
          description:
            "A place search hit (REQ-196): exact name match, then a prefix match on any of its names, then a pg_trgm fallback; normalizedScore is the cross-kind scale of migration 069.",
          properties: {
            id: { type: "string", example: "LOC_YAMOUSSOUKRO" },
            nameMain: { type: "string", example: "Yamoussoukro" },
            placeType: { type: "string", example: "ville" },
            countryId: {
              type: ["string", "null"],
              example: "CIV",
              description:
                "The place's country when it lies in one; null for a region that spans several (read countryIds).",
            },
            countryIds: {
              type: "array",
              items: { type: "string" },
              example: ["CIV"],
            },
            summary: { type: "string" },
            nameHistory: {
              oneOf: [
                { $ref: "#/components/schemas/NameHistoryV2" },
                { type: "null" },
              ],
            },
            relevance: { type: "number" },
            exactMatch: { type: "boolean" },
            normalizedScore: { type: "number", minimum: 0, maximum: 1 },
          },
          required: [
            "id",
            "nameMain",
            "placeType",
            "countryId",
            "exactMatch",
            "normalizedScore",
          ],
        },
        PlaceDetailEnvelope: {
          type: "object",
          properties: {
            data: { $ref: "#/components/schemas/PlaceV2" },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
        PlaceListEnvelope: {
          type: "object",
          properties: {
            data: {
              type: "array",
              items: { $ref: "#/components/schemas/PlaceSummaryV2" },
            },
            meta: { $ref: "#/components/schemas/ApiResponseMeta" },
            errors: {
              type: "array",
              items: { $ref: "#/components/schemas/ApiErrorEntry" },
              maxItems: 0,
            },
          },
          required: ["data", "meta", "errors"],
        },
      },
    },
    // The empty requirement is OpenAPI for "or no authentication": the key
    // selects a quota, it does not gate access.
    security: [{ BearerAuth: [] }, {}],
  },
  apis: ["./src/app/api/v2/**/*.ts"],
};

// @req REQ-084
export const swaggerSpecV2 = swaggerJsdoc(options);
