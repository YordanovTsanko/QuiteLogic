import { Schema, model, type InferSchemaType } from 'mongoose';

export const AD_PLACEMENTS = [
  'blog_post_top',
  'blog_post_middle',
  'blog_post_bottom',
  'blog_list',
  'info_sidebar',
] as const;

const adSlotSchema = new Schema(
  {
    key: { type: String, required: true, maxlength: 60 },
    placement: { type: String, enum: AD_PLACEMENTS, required: true },
    provider: { type: String, enum: ['adsense', 'custom', 'partner'], default: 'adsense' },
    enabled: { type: Boolean, default: false },
    adsenseSlotId: { type: String, maxlength: 40 },
    imageUrl: { type: String, maxlength: 300 },
    linkUrl: { type: String, maxlength: 500 },
    alt: { type: String, maxlength: 160 },
    label: { type: String, maxlength: 60 },
  },
  { _id: false },
);

/**
 * Единичен документ (key = 'main') с настройки, които администраторът може да редактира.
 * Празните полета падат обратно към стойностите от environment конфигурацията.
 */
const siteSettingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    company: {
      name: String,
      legalName: String,
      eik: String,
      vatNumber: String,
      address: String,
      city: String,
      country: String,
      email: String,
      phone: String,
      workingHours: String,
      description: { type: String, maxlength: 400 },
    },
    social: {
      facebook: String,
      instagram: String,
      linkedin: String,
      youtube: String,
    },
    seo: {
      defaultTitle: { type: String, maxlength: 70 },
      titleSuffix: { type: String, maxlength: 40 },
      defaultDescription: { type: String, maxlength: 170 },
      defaultOgImage: { type: String, maxlength: 300 },
      pages: {
        type: Map,
        of: new Schema({ title: String, description: String, ogImage: String }, { _id: false }),
        default: {},
      },
    },
    integrations: {
      googleAnalyticsId: String,
      googleTagManagerId: String,
      googleAdsId: String,
      googleAdsConversionLabel: String,
      metaPixelId: String,
      googleSiteVerification: String,
      bingSiteVerification: String,
    },
    ads: {
      enabled: { type: Boolean },
      adsenseClientId: String,
      slots: { type: [adSlotSchema], default: [] },
    },
  },
  { timestamps: true },
);

export type SiteSettingsAttrs = InferSchemaType<typeof siteSettingsSchema>;
export const SiteSettings = model('SiteSettings', siteSettingsSchema);
