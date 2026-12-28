import { logger } from '../config/logger.js';
import { BlogPost, Category, FAQ, Project, Service } from '../models/content.js';
import { blogSeed } from './data/blog.js';
import { faqSeed } from './data/faq.js';
import { blogCategoriesSeed, projectCategoriesSeed, projectsSeed } from './data/projects.js';
import { servicesSeed } from './data/services.js';
import { textUpdates } from './data/text-updates.js';

/**
 * Зарежда началното съдържание само в празни колекции — никога не презаписва редакции,
 * направени от администратора.
 */
export async function seedContentIfEmpty(force = false): Promise<Record<string, number>> {
  const result: Record<string, number> = {};

  if (force || (await Category.estimatedDocumentCount()) === 0) {
    for (const c of [...projectCategoriesSeed, ...blogCategoriesSeed]) {
      await Category.updateOne({ type: c.type, slug: c.slug }, { $setOnInsert: c }, { upsert: true });
    }
    result.categories = projectCategoriesSeed.length + blogCategoriesSeed.length;
  }

  const catId = async (type: 'project' | 'blog', slug: string) =>
    (await Category.findOne({ type, slug }).select('_id').lean())?._id;

  if (force || (await Service.estimatedDocumentCount()) === 0) {
    for (const s of servicesSeed)
      await Service.updateOne({ slug: s.slug }, { $setOnInsert: s }, { upsert: true });
    result.services = servicesSeed.length;
  }

  if (force || (await Project.estimatedDocumentCount()) === 0) {
    for (const { categorySlug, ...p } of projectsSeed) {
      await Project.updateOne(
        { slug: p.slug },
        {
          $setOnInsert: {
            ...p,
            isPlaceholder: true,
            isPublished: true,
            category: await catId('project', categorySlug),
          },
        },
        { upsert: true },
      );
    }
    result.projects = projectsSeed.length;
  }

  if (force || (await BlogPost.estimatedDocumentCount()) === 0) {
    let i = 0;
    for (const { categorySlug, ...b } of blogSeed) {
      const exists = await BlogPost.exists({ slug: b.slug });
      if (exists) continue;
      // Различни дати, за да има коректна подредба.
      const publishedAt = new Date(Date.now() - (i++ + 1) * 7 * 86_400_000);
      await BlogPost.create({
        ...b,
        isPublished: true,
        publishedAt,
        category: await catId('blog', categorySlug),
      });
    }
    result.blog = blogSeed.length;
  }

  if (force || (await FAQ.estimatedDocumentCount()) === 0) {
    let order = 1;
    for (const f of faqSeed)
      await FAQ.updateOne(
        { question: f.question },
        { $setOnInsert: { ...f, order: order++ } },
        { upsert: true },
      );
    result.faq = faqSeed.length;
  }

  if (Object.keys(result).length) logger.info(result, 'Начално съдържание: заредено');
  return result;
}

/**
 * Обновява непроменените начални текстове във вече попълнена база (виж data/text-updates.ts).
 * Безопасно при всяко стартиране: ако текстът е редактиран или вече е сменен, не прави нищо.
 */
export async function applyTextUpdates(): Promise<number> {
  let updated = 0;
  for (const { collection, key, field, from, to } of textUpdates) {
    const change = { $set: { [field]: to } };
    const res =
      collection === 'service'
        ? await Service.updateOne({ slug: key, [field]: { $in: from } }, change)
        : await FAQ.updateOne({ question: key, [field]: { $in: from } }, change);
    updated += res.modifiedCount;
  }
  if (updated) logger.info({ updated }, 'Начални текстове: обновени в базата');
  return updated;
}
