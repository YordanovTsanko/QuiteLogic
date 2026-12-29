import { m } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { Backdrop } from '@/components/effects/Backdrop';
import { ButtonLink } from '@/components/ui/Button';

export default function RequestSuccessPage() {
  return (
    <section className="relative -mb-(--section-half) grid min-h-[85vh] place-items-center overflow-hidden px-4 pt-28 pb-16">
      <Backdrop variant="hero" />
      <div className="relative max-w-xl text-center">
        <m.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          className="mx-auto grid size-24 place-items-center rounded-full bg-gradient-to-br from-success to-cyan text-ink-900 shadow-[0_0_80px_rgba(52,211,153,.45)]"
        >
          <Check className="size-12" strokeWidth={3} aria-hidden />
        </m.span>
        <h1 className="h-section mt-10">Благодарим ви! Запитването е изпратено.</h1>
        <p className="lead mt-5">
          Получихме информацията за вашия проект. Ще я прегледаме и ще се свържем с вас в рамките на работния
          ден.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/projects" iconRight={<ArrowRight className="size-4" />}>
            Разгледайте проектите
          </ButtonLink>
          <ButtonLink to="/" variant="secondary">
            Към началото
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
