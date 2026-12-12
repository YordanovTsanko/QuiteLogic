import type { Request, Response } from 'express';
import type { Model } from 'mongoose';
import { BlogPost, Category, FAQ, Project, Service } from '../models/content.js';
import { audit } from '../services/audit.service.js';
import { clearSsrCache } from '../services/render.service.js';
import { AppError } from '../utils/errors.js';

/* ============================ Публични ============================ */

const PUBLIC_CACHE = 'public, max-age=60, stale-while-revalidate=300';

export async function publicServices(_req: Request, res: Response) {
  const items = await Service.find({ isPublished: true })
    .sort({ order: 1, createdAt: 1 })
    .select('slug title shortDescription icon image features technologies order')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json(items);
}

export async function publicService(req: Request, res: Response) {
  const item = await Service.findOne({ slug: req.params.slug, isPublished: true }).select('-__v').lean();
  if (!item) throw AppError.notFound('Услугата не е намерена.');
  const related = await Service.find({ isPublished: true, _id: { $ne: item._id } })
    .sort({ order: 1 })
    .limit(3)
    .select('slug title shortDescription icon')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json({ ...item, related });
}

export async function publicProjects(req: Request, res: Response) {
  const { category, featured, limit } = req.query as { category?: string; featured?: string; limit?: string };
  const filter: Record<string, unknown> = { isPublished: true };
  if (featured === 'true') filter.featured = true;
  if (category && /^[a-z0-9-]{1,90}$/.test(category)) {
    const cat = await Category.findOne({ slug: category, type: 'project' }).select('_id').lean();
    if (!cat) {
      res.json([]);
      return;
    }
    filter.category = cat._id;
  }
  const max = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const items = await Project.find(filter)
    .sort({ featured: -1, order: 1, createdAt: -1 })
    .limit(max)
    .select('slug title summary technologies image isPlaceholder featured category order')
    .populate('category', 'name slug')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json(items);
}

export async function publicProject(req: Request, res: Response) {
  const item = await Project.findOne({ slug: req.params.slug, isPublished: true })
    .select('-__v')
    .populate('category', 'name slug')
    .lean();
  if (!item) throw AppError.notFound('Проектът не е намерен.');
  const related = await Project.find({ isPublished: true, _id: { $ne: item._id } })
    .sort({ featured: -1, order: 1 })
    .limit(3)
    .select('slug title summary image isPlaceholder technologies category')
    .populate('category', 'name slug')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json({ ...item, related });
}

export async function publicPosts(req: Request, res: Response) {
  const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 1000);
  const limit = Math.min(Math.max(Number(req.query.limit) || 9, 1), 30);
  const category = typeof req.query.category === 'string' ? req.query.category : undefined;
  const filter: Record<string, unknown> = { isPublished: true, publishedAt: { $lte: new Date() } };
  if (category && /^[a-z0-9-]{1,90}$/.test(category)) {
    const cat = await Category.findOne({ slug: category, type: 'blog' }).select('_id').lean();
    if (!cat) {
      res.json({ items: [], total: 0, page, pages: 1, limit });
      return;
    }
    filter.category = cat._id;
  }
  const [items, total] = await Promise.all([
    BlogPost.find(filter)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('slug title excerpt coverImage category tags readingMinutes publishedAt authorName')
      .populate('category', 'name slug')
      .lean(),
    BlogPost.countDocuments(filter),
  ]);
  res
    .set('Cache-Control', PUBLIC_CACHE)
    .json({ items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function publicPost(req: Request, res: Response) {
  const item = await BlogPost.findOne({
    slug: req.params.slug,
    isPublished: true,
    publishedAt: { $lte: new Date() },
  })
    .select('-__v')
    .populate('category', 'name slug')
    .lean();
  if (!item) throw AppError.notFound('Статията не е намерена.');
  const related = await BlogPost.find({
    isPublished: true,
    _id: { $ne: item._id },
    publishedAt: { $lte: new Date() },
  })
    .sort({ publishedAt: -1 })
    .limit(3)
    .select('slug title excerpt coverImage readingMinutes publishedAt')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json({ ...item, related });
}

export async function publicFaq(_req: Request, res: Response) {
  const items = await FAQ.find({ isPublished: true })
    .sort({ order: 1, createdAt: 1 })
    .select('question answer')
    .lean();
  res.set('Cache-Control', PUBLIC_CACHE).json(items);
}

export async function publicCategories(req: Request, res: Response) {
  const type = req.query.type === 'blog' ? 'blog' : 'project';
  const items = await Category.find({ type }).sort({ order: 1, name: 1 }).select('name slug').lean();
  res.set('Cache-Control', PUBLIC_CACHE).json(items);
}

/* ======================= Административен CRUD ======================= */

interface CrudOptions {
  entity: string;
  label: (doc: Record<string, unknown>) => string;
  searchFields: string[];
  defaultSort: Record<string, 1 | -1>;
  listSelect?: string;
  populate?: string;
  normalize?: (body: Record<string, unknown>) => Record<string, unknown>;
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const emptyRefsToNull = (body: Record<string, unknown>) => {
  const out = { ...body };
  if (out.category === '') out.category = null;
  // Празен низ означава „изчисти полето“ — undefined премахва стойността при doc.set().
  for (const k of ['image', 'coverImage', 'liveUrl', 'authorName']) if (out[k] === '') out[k] = undefined;
  return out;
};

// Model<any> е съзнателен избор — фабриката обслужва няколко различни схеми.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function crud(model: Model<any>, opts: CrudOptions) {
  return {
    async list(req: Request, res: Response) {
      const page = Math.min(Math.max(Number(req.query.page) || 1, 1), 10_000);
      const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
      const filter: Record<string, unknown> = {};
      const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
      if (q) {
        const rx = new RegExp(escapeRegex(q), 'i');
        filter.$or = opts.searchFields.map((f) => ({ [f]: rx }));
      }
      if (typeof req.query.type === 'string' && ['project', 'blog'].includes(req.query.type))
        filter.type = req.query.type;
      if (req.query.published === 'true') filter.isPublished = true;
      if (req.query.published === 'false') filter.isPublished = false;
      let query = model
        .find(filter)
        .sort(opts.defaultSort)
        .skip((page - 1) * limit)
        .limit(limit);
      if (opts.listSelect) query = query.select(opts.listSelect);
      if (opts.populate) query = query.populate(opts.populate, 'name slug');
      const [items, total] = await Promise.all([query.lean(), model.countDocuments(filter)]);
      res.json({ items, total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) });
    },

    async get(req: Request, res: Response) {
      const doc = await model.findById(req.params.id).lean();
      if (!doc) throw AppError.notFound();
      res.json(doc);
    },

    async create(req: Request, res: Response) {
      const body = (opts.normalize ?? emptyRefsToNull)(req.body as Record<string, unknown>);
      const doc = await model.create(body);
      clearSsrCache();
      await audit(req, {
        action: `${opts.entity}.create`,
        entity: opts.entity,
        entityId: String(doc._id),
        summary: opts.label(doc.toObject()),
      });
      res.status(201).json(doc.toObject());
    },

    async update(req: Request, res: Response) {
      const body = (opts.normalize ?? emptyRefsToNull)(req.body as Record<string, unknown>);
      const doc = await model.findById(req.params.id);
      if (!doc) throw AppError.notFound();
      doc.set(body);
      await doc.save();
      clearSsrCache();
      await audit(req, {
        action: `${opts.entity}.update`,
        entity: opts.entity,
        entityId: String(doc._id),
        summary: opts.label(doc.toObject()),
      });
      res.json(doc.toObject());
    },

    async remove(req: Request, res: Response) {
      const doc = await model.findByIdAndDelete(req.params.id).lean<Record<string, unknown>>();
      if (!doc) throw AppError.notFound();
      clearSsrCache();
      await audit(req, {
        action: `${opts.entity}.delete`,
        entity: opts.entity,
        entityId: String(doc._id),
        summary: opts.label(doc),
      });
      res.status(204).end();
    },
  };
}

export const servicesCrud = crud(Service, {
  entity: 'service',
  label: (d) => String(d.title ?? ''),
  searchFields: ['title', 'slug', 'shortDescription'],
  defaultSort: { order: 1, createdAt: 1 },
  listSelect: 'slug title icon order isPublished updatedAt',
});

export const projectsCrud = crud(Project, {
  entity: 'project',
  label: (d) => String(d.title ?? ''),
  searchFields: ['title', 'slug', 'summary'],
  defaultSort: { featured: -1, order: 1, createdAt: -1 },
  listSelect: 'slug title image category featured isPlaceholder order isPublished updatedAt',
  populate: 'category',
});

export const blogCrud = crud(BlogPost, {
  entity: 'blog',
  label: (d) => String(d.title ?? ''),
  searchFields: ['title', 'slug', 'excerpt'],
  defaultSort: { createdAt: -1 },
  listSelect: 'slug title coverImage category isPublished publishedAt updatedAt readingMinutes',
  populate: 'category',
});

export const categoriesCrud = crud(Category, {
  entity: 'category',
  label: (d) => String(d.name ?? ''),
  searchFields: ['name', 'slug'],
  defaultSort: { type: 1, order: 1, name: 1 },
  normalize: (b) => ({ ...b, description: b.description === '' ? undefined : b.description }),
});

export const faqCrud = crud(FAQ, {
  entity: 'faq',
  label: (d) => String(d.question ?? '').slice(0, 80),
  searchFields: ['question', 'answer'],
  defaultSort: { order: 1, createdAt: 1 },
  normalize: (b) => b,
});

/** Категориите не се изтриват, ако се използват. */
export async function removeCategory(req: Request, res: Response) {
  const id = req.params.id;
  const [p, b] = await Promise.all([
    Project.countDocuments({ category: id }),
    BlogPost.countDocuments({ category: id }),
  ]);
  if (p + b > 0) throw AppError.conflict(`Категорията се използва от ${p + b} записа. Първо ги преместете.`);
  return categoriesCrud.remove(req, res);
}
