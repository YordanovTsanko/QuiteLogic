import { ArrowRight, Compass, HeartHandshake, Layers, ShieldCheck } from 'lucide-react';
import { PageHero } from '@/components/content/PageHero';
import { GlowField } from '@/components/effects/GlowField';
import { FinalCta, TechSection, WhyUsSection } from '@/components/home/sections';
import { ButtonLink } from '@/components/ui/Button';
import { Reveal, SectionHeading, SmartImage } from '@/components/ui/misc';
import { media } from '@/config/media';

const values = [
  {
    icon: Compass,
    title: 'Яснота преди код',
    text: 'Първо разбираме проблема и целта. Едва тогава избираме технологии и обхват.',
  },
  {
    icon: Layers,
    title: 'Качество в детайлите',
    text: 'Типизиран код, тестове, достъпност, скорост и сигурност са част от всеки проект.',
  },
  {
    icon: HeartHandshake,
    title: 'Партньорство',
    text: 'Работим прозрачно: виждате напредъка, участвате в решенията и знаете какво следва.',
  },
  {
    icon: ShieldCheck,
    title: 'Отговорност',
    text: 'Оставаме до вас и след публикуването — поддръжка, обновления и развитие.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="За нас"
        crumbs={[{ label: 'За нас' }]}
        title={
          <>
            Студио за <span className="text-gradient">уеб и софтуерна разработка</span>
          </>
        }
        lead="Изграждаме уебсайтове, онлайн магазини и бизнес софтуер за компании в България. Комбинираме дизайн, инженерство и разбиране за бизнеса."
      />

      <section className="pb-12">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="space-y-5 text-lg leading-relaxed text-fg-muted">
            <p>
              Вярваме, че добрият софтуер е незабележим — той просто работи. Клиентите ви намират
              информацията, поръчват без усилие, а екипът ви спестява часове ръчна работа всяка седмица.
            </p>
            <p>
              Затова всеки проект започва с разговор, а не с оферта по шаблон. Описваме процесите ви,
              определяме кое носи най-голяма стойност и го изграждаме на етапи, които виждате и тествате.
            </p>
            <p>
              Работим с модерни и поддържани технологии, пишем документиран код и предаваме проекта така, че
              да може да се развива дългосрочно.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <GlowField className="overflow-hidden rounded-[2rem] border border-white/[0.08]">
              <SmartImage
                src={media.team.placeholder}
                alt="Място за снимка на екипа"
                width={600}
                height={600}
                className="aspect-[4/3] w-full object-cover"
              />
            </GlowField>
            <p className="mt-3 text-center text-xs text-fg-dim">
              Мястото е подготвено за снимки на екипа (client/public/images/team/).
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section" aria-labelledby="values-title">
        <div className="container-page">
          <SectionHeading
            id="values-title"
            eyebrow="Ценности"
            title="Принципите, по които работим"
            align="center"
          />
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v, i) => (
              <Reveal
                key={v.title}
                delay={0.05 * i}
                className="rounded-3xl border border-white/[0.07] bg-ink-800/60 p-7"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-brand/40 to-electric/30">
                  <v.icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 text-lg font-extrabold">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{v.text}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-12 flex justify-center">
            <ButtonLink to="/process" variant="outline" iconRight={<ArrowRight className="size-4" />}>
              Вижте как работим
            </ButtonLink>
          </Reveal>
        </div>
      </section>
      <WhyUsSection />
      <TechSection />
      <FinalCta />
    </>
  );
}
