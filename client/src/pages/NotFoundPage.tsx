import { ArrowRight, Home } from 'lucide-react';
import { useEffect } from 'react';
import { Backdrop } from '@/components/effects/Backdrop';
import { ButtonLink } from '@/components/ui/Button';

export default function NotFoundPage() {
  useEffect(() => {
    // Страницата не трябва да се индексира (сървърът връща и HTTP 404).
    let robots = document.head.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
    document.title = 'Страницата не е намерена';
  }, []);

  return (
    <section
      className="relative grid min-h-[85vh] place-items-center overflow-hidden px-4 pt-28 pb-16"
      data-testid="not-found"
    >
      <Backdrop variant="hero" />
      <div className="relative max-w-xl text-center">
        <p
          className="text-gradient-animated text-[clamp(6rem,20vw,11rem)] leading-none font-extrabold tracking-tighter"
          aria-hidden
        >
          404
        </p>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Страницата не е намерена</h1>
        <p className="lead mt-4">
          Възможно е адресът да е грешен или страницата да е преместена. Ето няколко полезни посоки:
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink to="/" iconLeft={<Home className="size-4" />}>
            Към началото
          </ButtonLink>
          <ButtonLink to="/services" variant="secondary" iconRight={<ArrowRight className="size-4" />}>
            Услуги
          </ButtonLink>
          <ButtonLink to="/contact" variant="ghost">
            Контакти
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
