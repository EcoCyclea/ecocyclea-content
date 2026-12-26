#!/usr/bin/env node
/**
 * validate.mjs — valide tout le contenu du repo :
 *  - frontmatter des articles vs schemas/article.frontmatter.schema.json
 *  - brands.fr-FR.json vs schemas/brands.schema.json
 *  - règles éditoriales : status=published ⇒ validatedBy/validatedAt + ≥1 lien ;
 *    liens en HTTPS uniquement ; catégories et labels dans les listes blanches ;
 *    readingMinutes (si présent) == valeur auto-calculée ; score ≥ 60 et cohérent
 *    avec rubricVersion ; id/slug uniques ; slug == nom de fichier ; catégorie == dossier.
 *
 * Usage : node validate.mjs   (exit 1 si erreurs)
 * Export : validateAll({ root }) → { errors: string[], warnings: string[] }
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
  REPO_ROOT,
  HEALTH_CATEGORIES,
  BRAND_CATEGORIES,
  RUBRIC_VERSION,
  MIN_PUBLISH_SCORE,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  TRANSLATIONS_DIR,
} from './lib/repo.mjs';
import { parseArticleFile, computeReadingMinutes } from './lib/frontmatter.mjs';

function newAjv() {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  return ajv;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function isHttpsUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password && u.hostname.includes('.');
  } catch {
    return false;
  }
}

function isValidDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function validateAll(root = REPO_ROOT) {
  const contentDir = path.join(root, 'content');
  const schemasDir = path.join(root, 'schemas');
  const errors = [];
  const warnings = [];
  const ajv = newAjv();

  const articleSchema = ajv.compile(
    JSON.parse(readFileSync(path.join(schemasDir, 'article.frontmatter.schema.json'), 'utf8')),
  );
  const brandsSchema = ajv.compile(
    JSON.parse(readFileSync(path.join(schemasDir, 'brands.schema.json'), 'utf8')),
  );
  const labelsCatalog = JSON.parse(
    readFileSync(path.join(schemasDir, 'labels.catalog.json'), 'utf8'),
  );
  const labelIds = new Set(labelsCatalog.labels.map((l) => l.id));

  const screeningSchema = ajv.compile(
    JSON.parse(readFileSync(path.join(schemasDir, 'screening-schedule.schema.json'), 'utf8')),
  );

  // ---------- Articles ----------
  const seenIds = new Set();
  const seenSlugs = new Set();
  const publishedSlugs = new Set();
  const healthDir = path.join(contentDir, 'health');
  const articleFiles = walk(healthDir).filter((f) => f.endsWith('.md'));

  for (const file of articleFiles) {
    const rel = path.relative(root, file);
    let parsed;
    try {
      parsed = parseArticleFile(file);
    } catch (err) {
      errors.push(err.message);
      continue;
    }
    const { data, body } = parsed;

    if (!articleSchema(data)) {
      for (const e of articleSchema.errors) errors.push(`${rel}: schéma frontmatter: ${e.instancePath || '/'} ${e.message}`);
      continue;
    }

    // Cohérence slug / nom de fichier / dossier catégorie
    const fileSlug = path.basename(file, '.md');
    if (data.slug !== fileSlug) errors.push(`${rel}: slug '${data.slug}' ≠ nom de fichier '${fileSlug}'`);
    const dirCategory = path.basename(path.dirname(file));
    if (!HEALTH_CATEGORIES.includes(dirCategory)) {
      errors.push(`${rel}: dossier de catégorie '${dirCategory}' hors liste blanche (${HEALTH_CATEGORIES.join(', ')})`);
    } else if (data.category !== dirCategory) {
      errors.push(`${rel}: category '${data.category}' ≠ dossier '${dirCategory}'`);
    }
    if (seenIds.has(data.id)) errors.push(`${rel}: id '${data.id}' en doublon`);
    if (seenSlugs.has(data.slug)) errors.push(`${rel}: slug '${data.slug}' en doublon`);
    seenIds.add(data.id);
    seenSlugs.add(data.slug);
    if (data.status === 'published') publishedSlugs.add(data.slug);

    // Liens : HTTPS uniquement, pas d'identifiants dans l'URL
    data.links.forEach((link, i) => {
      if (!isHttpsUrl(link.url)) {
        errors.push(`${rel}: links[${i}].url '${link.url}' doit être une URL HTTPS valide sans identifiants`);
      }
    });

    // Règle éditoriale : publié ⇒ métadonnées de validation + au moins une source
    if (data.status === 'published') {
      if (!data.validatedBy || !data.validatedAt) {
        errors.push(`${rel}: status 'published' exige validatedBy et validatedAt (sign-off gynécologue)`);
      }
      if (!data.links || data.links.length < 1) {
        errors.push(`${rel}: un article publié exige au moins un lien de source vérifié`);
      }
      if (!isValidDate(data.publishedAt)) errors.push(`${rel}: publishedAt doit être AAAA-MM-JJ`);
      if (isValidDate(data.validatedAt) && isValidDate(data.publishedAt) && data.validatedAt > data.publishedAt) {
        errors.push(`${rel}: validatedAt (${data.validatedAt}) est postérieur à publishedAt (${data.publishedAt})`);
      }
    }
    if (data.validatedAt && !isValidDate(data.validatedAt)) {
      errors.push(`${rel}: validatedAt doit être au format AAAA-MM-JJ`);
    }

    // readingMinutes : s'il est renseigné, il doit correspondre au calcul auto
    const computed = computeReadingMinutes(body);
    if (data.readingMinutes !== undefined && data.readingMinutes !== computed) {
      errors.push(
        `${rel}: readingMinutes=${data.readingMinutes} mais le calcul automatique donne ${computed} min — corrigez ou retirez le champ`,
      );
    }
  }

  if (articleFiles.length === 0) warnings.push('Aucun article trouvé sous content/health/');

  // ---------- Traductions (content/translations/<lang>/) ----------
  // Chaque traduction partage l'id/slug de son article source (locale par défaut) :
  // c'est ce qui garantit « le même article, traduit ». Un article publié sans
  // traduction produit un warning (repli sur la langue par défaut au build).
  if (existsSync(TRANSLATIONS_DIR)) {
    for (const lang of readdirSync(TRANSLATIONS_DIR)) {
      const langDir = path.join(TRANSLATIONS_DIR, lang);
      if (!statSync(langDir).isDirectory()) continue;
      const locale = SUPPORTED_LOCALES.find((l) => l.split('-')[0] === lang);
      if (!locale) {
        errors.push(`content/translations/${lang}: langue '${lang}' hors SUPPORTED_LOCALES (${SUPPORTED_LOCALES.join(', ')})`);
        continue;
      }
      const translationFiles = walk(langDir).filter((f) => f.endsWith('.md'));
      const seenTranslationSlugs = new Set();
      for (const file of translationFiles) {
        const rel = path.relative(root, file);
        let parsed;
        try {
          parsed = parseArticleFile(file);
        } catch (err) {
          errors.push(err.message);
          continue;
        }
        const { data } = parsed;
        if (!articleSchema(data)) {
          for (const e of articleSchema.errors) errors.push(`${rel}: schéma frontmatter: ${e.instancePath || '/'} ${e.message}`);
          continue;
        }
        const fileSlug = path.basename(file, '.md');
        if (data.slug !== fileSlug) errors.push(`${rel}: slug '${data.slug}' ≠ nom de fichier '${fileSlug}'`);
        const dirCategory = path.basename(path.dirname(file));
        if (!HEALTH_CATEGORIES.includes(dirCategory)) {
          errors.push(`${rel}: dossier de catégorie '${dirCategory}' hors liste blanche (${HEALTH_CATEGORIES.join(', ')})`);
        } else if (data.category !== dirCategory) {
          errors.push(`${rel}: category '${data.category}' ≠ dossier '${dirCategory}'`);
        }
        if (seenTranslationSlugs.has(data.slug)) errors.push(`${rel}: slug '${data.slug}' en doublon dans translations/${lang}`);
        seenTranslationSlugs.add(data.slug);
        // Parité avec la source : l'id doit exister dans content/health/ et le slug correspondre
        if (!seenIds.has(data.id)) {
          errors.push(`${rel}: id '${data.id}' sans article source correspondant dans content/health/ — la traduction doit partager l'id de son article fr`);
        } else if (!seenSlugs.has(data.slug)) {
          errors.push(`${rel}: slug '${data.slug}' sans article source correspondant dans content/health/`);
        }
        data.links.forEach((link, i) => {
          if (!isHttpsUrl(link.url)) {
            errors.push(`${rel}: links[${i}].url '${link.url}' doit être une URL HTTPS valide sans identifiants`);
          }
        });
        if (data.status === 'published' && (!data.validatedBy || !data.validatedAt)) {
          errors.push(`${rel}: status 'published' exige validatedBy et validatedAt (repris du sign-off de l'article source)`);
        }
      }
      for (const slug of publishedSlugs) {
        if (!seenTranslationSlugs.has(slug)) {
          warnings.push(`content/translations/${lang}: l'article publié '${slug}' n'a pas de traduction — repli sur ${DEFAULT_LOCALE} au build`);
        }
      }
    }
  }

  // ---------- Calendrier de dépistage gynécologique ----------
  const schedulePath = path.join(contentDir, 'screening', 'schedule.fr-FR.json');
  try {
    const scheduleDoc = JSON.parse(readFileSync(schedulePath, 'utf8'));
    if (!screeningSchema(scheduleDoc)) {
      for (const e of screeningSchema.errors) {
        errors.push(`screening/schedule.fr-FR.json: schéma: ${e.instancePath || '/'} ${e.message}`);
      }
    } else {
      if (!isHttpsUrl(scheduleDoc.source.url)) {
        errors.push(`screening/schedule.fr-FR.json: source.url '${scheduleDoc.source.url}' doit être une URL HTTPS valide`);
      }
      const seenExamIds = new Set();
      for (const [i, exam] of scheduleDoc.exams.entries()) {
        const where = `screening/schedule.fr-FR.json: exams[${i}] (${exam.id})`;
        if (seenExamIds.has(exam.id)) errors.push(`${where}: id d'examen en doublon`);
        seenExamIds.add(exam.id);
        const s = exam.schedule;
        if (s.kind === 'age-schedule') {
          if (s.ages.some((a) => a >= s.untilAge)) {
            errors.push(`${where}: un âge de la liste doit être strictement inférieur à untilAge (${s.untilAge})`);
          }
        }
        if (s.kind === 'interval-by-age' && s.fromAge >= s.untilAge) {
          errors.push(`${where}: fromAge (${s.fromAge}) doit être strictement inférieur à untilAge (${s.untilAge})`);
        }
      }
      // Règle éditoriale : publié ⇒ sign-off gynécologue (mêmes exigences que les articles)
      if (scheduleDoc.status === 'published') {
        if (!scheduleDoc.validatedBy || !scheduleDoc.validatedAt) {
          errors.push(`screening/schedule.fr-FR.json: status 'published' exige validatedBy et validatedAt (sign-off gynécologue)`);
        }
        if (isValidDate(scheduleDoc.validatedAt) && isValidDate(scheduleDoc.publishedAt) && scheduleDoc.validatedAt > scheduleDoc.publishedAt) {
          errors.push(`screening/schedule.fr-FR.json: validatedAt (${scheduleDoc.validatedAt}) est postérieur à publishedAt (${scheduleDoc.publishedAt})`);
        }
      }
    }
  } catch (err) {
    errors.push(`screening/schedule.fr-FR.json: lecture/JSON invalide: ${err.message}`);
  }

  // ---------- Marques ----------
  const brandsPath = path.join(contentDir, 'brands', 'brands.fr-FR.json');
  let brandsDoc = null;
  try {
    brandsDoc = JSON.parse(readFileSync(brandsPath, 'utf8'));
  } catch (err) {
    errors.push(`content/brands/brands.fr-FR.json: JSON invalide: ${err.message}`);
  }
  if (brandsDoc) {
    if (!brandsSchema(brandsDoc)) {
      for (const e of brandsSchema.errors) {
        errors.push(`brands.fr-FR.json: schéma: ${e.instancePath || '/'} ${e.message}`);
      }
    } else {
      if (brandsDoc.rubricVersion !== RUBRIC_VERSION) {
        errors.push(
          `brands.fr-FR.json: rubricVersion '${brandsDoc.rubricVersion}' ≠ version courante '${RUBRIC_VERSION}' — mettez à jour la grille ou rescorez`,
        );
      }
      const seenBrandIds = new Set();
      const seenBrandSlugs = new Set();
      for (const [i, brand] of brandsDoc.brands.entries()) {
        const where = `brands.fr-FR.json: brands[${i}] (${brand.slug || brand.id || '?'})`;
        if (brand.rubricVersion !== brandsDoc.rubricVersion) {
          errors.push(`${where}: rubricVersion '${brand.rubricVersion}' ≠ rubricVersion du fichier '${brandsDoc.rubricVersion}'`);
        }
        if (brand.score < MIN_PUBLISH_SCORE) {
          errors.push(`${where}: score ${brand.score} < ${MIN_PUBLISH_SCORE} (minimum de publication) — l'entrée ne peut pas être publiée`);
        }
        for (const c of brand.categories) {
          if (!BRAND_CATEGORIES.includes(c)) errors.push(`${where}: catégorie '${c}' hors liste blanche`);
        }
        for (const l of brand.labels) {
          if (!labelIds.has(l)) errors.push(`${where}: label '${l}' inconnu du catalogue schemas/labels.catalog.json`);
        }
        if (!isHttpsUrl(brand.url)) errors.push(`${where}: url '${brand.url}' doit être HTTPS`);
        if (seenBrandIds.has(brand.id)) errors.push(`${where}: id en doublon`);
        if (seenBrandSlugs.has(brand.slug)) errors.push(`${where}: slug en doublon`);
        seenBrandIds.add(brand.id);
        seenBrandSlugs.add(brand.slug);
        if (!isValidDate(brand.reviewedAt)) errors.push(`${where}: reviewedAt doit être AAAA-MM-JJ`);
      }
    }
  }

  return { errors, warnings };
}

// ---------- main ----------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { errors, warnings } = validateAll(REPO_ROOT);
  for (const w of warnings) console.warn(`⚠️  ${w}`);
  if (errors.length > 0) {
    console.error(`\n❌ Validation échouée (${errors.length} erreur(s)) :`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log('✅ Validation du contenu OK');
}
