import { Schema, model, Types, type InferSchemaType } from 'mongoose';

const seoSchema = new Schema(
  {
    title: { type: String, maxlength: 70 },
    description: { type: String, maxlength: 170 },
    ogImage: { type: String, maxlength: 300 },
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

const faqItemSchema = new Schema(
  { question: { type: String, maxlength: 300 }, answer: { type: String, maxlength: 2000 } },
  { _id: false },
);

/* ----------------------------- Категории ----------------------------- */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, maxlength: 90 },
    type: { type: String, enum: ['project', 'blog'], required: true },
    description: { type: String, maxlength: 300 },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
categorySchema.index({ type: 1, slug: 1 }, { unique: true });
export const Category = model('Category', categorySchema);

/* ------------------------------ Услуги ------------------------------- */
const serviceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, maxlength: 90 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    shortDescription: { type: String, required: true, maxlength: 300 },
    description: { type: String, default: '', maxlength: 20000 },
    icon: { type: String, default: 'code', maxlength: 40 },
    image: { type: String, maxlength: 300 },
    features: { type: [String], default: [] },
    deliverables: { type: [String], default: [] },
    technologies: { type: [String], default: [] },
    faq: { type: [faqItemSchema], default: [] },
    seo: { type: seoSchema, default: () => ({}) },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
serviceSchema.index({ isPublished: 1, order: 1 });
export const Service = model('Service', serviceSchema);
export type ServiceAttrs = InferSchemaType<typeof serviceSchema>;

/* ------------------------------ Проекти ------------------------------ */
const projectSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, maxlength: 90 },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: Types.ObjectId, ref: 'Category' },
    summary: { type: String, required: true, maxlength: 400 },
    description: { type: String, default: '', maxlength: 20000 },
    challenge: { type: String, default: '', maxlength: 5000 },
    solution: { type: String, default: '', maxlength: 5000 },
    technologies: { type: [String], default: [] },
    image: { type: String, maxlength: 300 },
    gallery: { type: [String], default: [] },
    liveUrl: { type: String, maxlength: 300 },
    isPlaceholder: { type: Boolean, default: false },
    featured: { type: Boolean, default: false },
    seo: { type: seoSchema, default: () => ({}) },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
projectSchema.index({ isPublished: 1, featured: -1, order: 1 });
export const Project = model('Project', projectSchema);
export type ProjectAttrs = InferSchemaType<typeof projectSchema>;

/* ---------------------------- Блог статии ---------------------------- */
const blogPostSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, maxlength: 90 },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    excerpt: { type: String, required: true, maxlength: 400 },
    content: { type: String, required: true, maxlength: 100000 },
    coverImage: { type: String, maxlength: 300 },
    category: { type: Types.ObjectId, ref: 'Category' },
    tags: { type: [String], default: [] },
    authorName: { type: String, maxlength: 120 },
    readingMinutes: { type: Number, default: 1 },
    publishedAt: { type: Date },
    isPublished: { type: Boolean, default: false },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true },
);
blogPostSchema.index({ isPublished: 1, publishedAt: -1 });
blogPostSchema.pre('save', function () {
  const words = (this.content ?? '').split(/\s+/).filter(Boolean).length;
  this.readingMinutes = Math.max(1, Math.round(words / 200));
  if (this.isPublished && !this.publishedAt) this.publishedAt = new Date();
});
export const BlogPost = model('BlogPost', blogPostSchema);
export type BlogPostAttrs = InferSchemaType<typeof blogPostSchema>;

/* -------------------------------- FAQ -------------------------------- */
const faqSchema = new Schema(
  {
    question: { type: String, required: true, maxlength: 300 },
    answer: { type: String, required: true, maxlength: 3000 },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
faqSchema.index({ isPublished: 1, order: 1 });
export const FAQ = model('FAQ', faqSchema);
