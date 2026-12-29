import { useEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { cn } from '@/utils/cn';

/**
 * Еднакъв скрол във всички браузъри.
 *
 * Chrome, Edge, Opera и Safari на Mac стилизират вградения скрол с ::-webkit-scrollbar (styles/index.css) —
 * там този компонент не прави нищо. Firefox и iOS Safari не го поддържат: тогава вграденият скрол се
 * скрива (html.custom-scroll) и лентата се рисува тук. Самото скролване винаги остава на браузъра.
 */
const PROBE_WIDTH = 23;
let mode: 'native' | 'custom' | undefined;

/** Мери дали браузърът наистина прилага ::-webkit-scrollbar, вместо да разчита на името му. */
function detect(): 'native' | 'custom' {
  if (mode) return mode;
  const probe = document.createElement('div');
  probe.className = 'scroll-probe';
  document.body.appendChild(probe);
  const applied = Math.abs(probe.offsetWidth - probe.clientWidth - PROBE_WIDTH) <= 1;
  probe.remove();
  mode = applied ? 'native' : 'custom';
  document.documentElement.classList.toggle('custom-scroll', mode === 'custom');
  return mode;
}
const subscribe = () => () => undefined;
const useScrollMode = () => useSyncExternalStore(subscribe, detect, () => 'native' as const);

const EDGE = 10;
const MIN_THUMB = 40;

/** Лента за елемента `target`; сложете я до него, в общ родител с position. Без `target` — за страницата. */
export function CustomScrollbar({ target }: { target?: RefObject<HTMLElement | null> }) {
  return useScrollMode() === 'custom' ? <Bar target={target} /> : null;
}

function Bar({ target }: { target?: RefObject<HTMLElement | null> }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const page = !target;

  useEffect(() => {
    const el = target ? target.current : document.documentElement;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!el || !track || !thumb) return;
    // На телефон страницата ползва системния индикатор — той се показва само докато се скролва.
    if (page && window.matchMedia('(pointer: coarse)').matches) return;

    let raf = 0;
    const measure = () => {
      const range = el.scrollHeight - el.clientHeight;
      const room = el.clientHeight - EDGE * 2;
      const size = Math.min(room, Math.max(MIN_THUMB, (room * el.clientHeight) / el.scrollHeight));
      return { range, room, size };
    };
    const paint = () => {
      raf = 0;
      const { range, room, size } = measure();
      const locked = page && getComputedStyle(document.body).overflowY === 'hidden';
      const visible = range > 1 && room > MIN_THUMB && !locked;
      track.style.visibility = visible ? 'visible' : 'hidden';
      // Елементът може да отдели място за лентата с data-has-bar:pr-*.
      if (!page) el.toggleAttribute('data-has-bar', visible);
      if (!visible) return;
      if (!page) {
        track.style.top = `${el.offsetTop + el.clientTop}px`;
        track.style.left = `${el.offsetLeft + el.clientLeft + el.clientWidth - track.offsetWidth}px`;
        track.style.height = `${el.clientHeight}px`;
      }
      thumb.style.height = `${size}px`;
      thumb.style.transform = `translateY(${EDGE + (el.scrollTop / range) * (room - size)}px)`;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();

    const scroller: HTMLElement | Window = page ? window : el;
    scroller.addEventListener('scroll', schedule, { passive: true });
    el.addEventListener('input', schedule);
    window.addEventListener('resize', schedule);
    const resize = new ResizeObserver(schedule);
    resize.observe(el);
    if (page) resize.observe(document.body);
    // Съдържанието се е сменило (нови редове, филтър, отворен въпрос) или страницата е заключена от прозорец.
    const mutations = new MutationObserver(schedule);
    if (page) mutations.observe(document.body, { attributes: true, attributeFilter: ['style'] });
    else mutations.observe(el, { childList: true, subtree: true, characterData: true });

    // Влачене на плъзгача; клик по лентата го премества там.
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const { range, room, size } = measure();
      if (e.target !== thumb) {
        const y = e.clientY - track.getBoundingClientRect().top - EDGE - size / 2;
        el.scrollTo({ top: (y / (room - size)) * range, behavior: 'instant' });
      }
      const startY = e.clientY;
      const startTop = el.scrollTop;
      track.setPointerCapture(e.pointerId);
      track.dataset.dragging = '1';
      const onMove = (ev: PointerEvent) =>
        el.scrollTo({
          top: startTop + ((ev.clientY - startY) / (room - size)) * range,
          behavior: 'instant',
        });
      const onUp = () => {
        delete track.dataset.dragging;
        track.removeEventListener('pointermove', onMove);
        track.removeEventListener('pointerup', onUp);
        track.removeEventListener('pointercancel', onUp);
      };
      track.addEventListener('pointermove', onMove);
      track.addEventListener('pointerup', onUp);
      track.addEventListener('pointercancel', onUp);
    };
    track.addEventListener('pointerdown', onDown);

    return () => {
      cancelAnimationFrame(raf);
      scroller.removeEventListener('scroll', schedule);
      el.removeEventListener('input', schedule);
      window.removeEventListener('resize', schedule);
      track.removeEventListener('pointerdown', onDown);
      resize.disconnect();
      mutations.disconnect();
    };
  }, [target, page]);

  return (
    <div
      ref={trackRef}
      data-scrollbar={page ? 'page' : 'area'}
      className={cn(
        'group/bar invisible w-3.5 touch-none pointer-coarse:pointer-events-none',
        page ? 'fixed inset-y-0 right-0 z-[55]' : 'absolute z-10',
      )}
      aria-hidden
    >
      <div
        ref={thumbRef}
        className="mx-auto w-1.5 rounded-full bg-gradient-to-b from-brand to-magenta transition-[width] duration-200 group-hover/bar:w-2 group-data-dragging/bar:w-2"
      />
    </div>
  );
}
