import { useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';

/**
 * Живо административно табло в началния екран — SVG + CSS (styles/service-visuals.css).
 * На всеки LOOP милисекунди пристига „нова поръчка“: приходите растат, а заявката сменя статуса си.
 * Движи се само докато е на екрана; при намалено движение остава готовата картинка.
 */
const LOOP = 7000;
const ORDER = 2480;

const C = {
  bg: '#110e26',
  panel: '#17133a',
  line: '#2e2766',
  fg: '#edebfa',
  muted: '#a9a4c8',
  dim: '#5e5893',
  brand: '#8b5cf6',
  electric: '#3b82f6',
  magenta: '#e879f9',
  success: '#34d399',
  warning: '#fbbf24',
};
const NAV = ['Табло', 'Проекти', 'Клиенти', 'Задачи', 'Отчети', 'Настройки'];
const LINE =
  'M218 408C235 408 235 392 252 392S269 400 286 400S303 374 320 374S337 380 354 380S371 354 388 354S405 360 422 360S439 334 456 334S473 340 490 340S507 312 524 312S541 320 558 320S582 290 600 290';
/** Дял, отместване (в % от окръжността) и цвят на сегментите. */
const DONUT: [number, number, string][] = [
  [42, 0, C.brand],
  [31, 44, C.electric],
  [21, 77, C.magenta],
];

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });
const formatNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

export function HeroDashboard({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const id = setInterval(() => setTick((t) => t + 1), LOOP);
    return () => clearInterval(id);
  }, [inView, reduced]);

  const step = tick % 5;
  const won = tick % 2 === 1;
  const stats = [
    { label: 'Приходи', value: formatNumber(48260 + step * ORDER), badge: '+12%', live: true },
    { label: 'Нови клиенти', value: String(126 + step), badge: '+8%', live: true },
    { label: 'Активни проекти', value: '18', badge: '+3', live: false },
    { label: 'Конверсия', value: '4,8%', badge: '+0,6', live: false },
  ];

  return (
    <div ref={ref} data-play={inView ? '1' : '0'} className={className}>
      <svg
        viewBox="0 0 920 664"
        className="sv h-auto w-full"
        role="img"
        aria-label="Визуализация на административно табло с графики и статистики"
        fontFamily="inherit"
      >
        <defs>
          <linearGradient id="hd-g" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#7c3aed" />
            <stop offset="1" stopColor={C.electric} />
          </linearGradient>
          <linearGradient id="hd-m" x1="0" y1="0" x2="1" y2="0">
            <stop stopColor={C.brand} />
            <stop offset="1" stopColor={C.magenta} />
          </linearGradient>
          <linearGradient id="hd-a" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={C.brand} stopOpacity=".45" />
            <stop offset="1" stopColor={C.brand} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Прозорец */}
        <rect x="40" y="46" width="840" height="550" rx="18" fill={C.bg} stroke={C.line} />
        <path d="M40 64a18 18 0 0 1 18-18h804a18 18 0 0 1 18 18v18H40Z" fill={C.panel} />
        <path d="M40 82h146v514H58a18 18 0 0 1-18-18Z" fill={C.panel} fillOpacity=".7" />
        <circle cx="60" cy="64" r="5" fill="#f87171" />
        <circle cx="77" cy="64" r="5" fill={C.warning} />
        <circle cx="94" cy="64" r="5" fill={C.success} />
        <rect x="330" y="54" width="240" height="20" rx="10" fill={C.bg} stroke={C.line} />
        <text x="450" y="68" fontSize="10.5" fontWeight="500" fill={C.muted} textAnchor="middle">
          app.studio.bg/dashboard
        </text>

        {/* Меню */}
        <rect x="56" y="98" width="24" height="24" rx="8" fill="url(#hd-g)" />
        <rect x="88" y="106" width="68" height="8" rx="4" fill={C.fg} fillOpacity=".85" />
        <rect
          className="hd-tab"
          x="50"
          y="137"
          width="126"
          height="28"
          rx="9"
          fill={C.brand}
          fillOpacity=".24"
          stroke={C.brand}
          strokeOpacity=".45"
        />
        {NAV.map((label, i) => (
          <g key={label}>
            <rect x="60" y={145 + i * 32} width="12" height="12" rx="4" fill={i === 0 ? C.brand : C.dim} />
            <text x="82" y={155.5 + i * 32} fontSize="12" fontWeight="600" fill={C.muted}>
              {label}
            </text>
          </g>
        ))}

        {/* Заглавие и бутон */}
        <text x="204" y="120" fontSize="20" fontWeight="800" fill={C.fg}>
          Добре дошли отново
        </text>
        <text x="204" y="138" fontSize="11.5" fontWeight="500" fill={C.muted}>
          Ето какво се случва в бизнеса ви днес
        </text>
        <g className="hd-press">
          <rect x="752" y="102" width="112" height="32" rx="16" fill="url(#hd-g)" />
          <text x="808" y="122" fontSize="12" fontWeight="700" fill="#fff" textAnchor="middle">
            + Нов проект
          </text>
        </g>

        {/* Показатели */}
        {stats.map((s, i) => (
          <g key={s.label}>
            <rect x={204 + i * 168} y="154" width="156" height="68" rx="12" fill={C.panel} stroke={C.line} />
            <text x={217 + i * 168} y="175" fontSize="11" fontWeight="500" fill={C.muted}>
              {s.label}
            </text>
            <text
              key={s.live ? tick : 'static'}
              className={s.live && tick > 0 ? 'hd-count' : undefined}
              x={217 + i * 168}
              y="205"
              fontSize="21"
              fontWeight="800"
              fill={C.fg}
            >
              {s.value}
            </text>
            <rect
              x={306 + i * 168}
              y="189"
              width="44"
              height="20"
              rx="10"
              fill={C.success}
              fillOpacity=".14"
            />
            <text
              x={328 + i * 168}
              y="203"
              fontSize="10.5"
              fontWeight="700"
              fill={C.success}
              textAnchor="middle"
            >
              {s.badge}
            </text>
          </g>
        ))}

        {/* Растеж */}
        <rect x="204" y="234" width="420" height="196" rx="14" fill={C.panel} stroke={C.line} />
        <text x="220" y="258" fontSize="13.5" fontWeight="700" fill={C.fg}>
          Растеж
        </text>
        <text x="220" y="275" fontSize="11" fontWeight="500" fill={C.muted}>
          Последните 12 месеца
        </text>
        <path d="M218 318h390M218 354h390M218 390h390" stroke="#fff" strokeOpacity=".05" />
        <path className="hd-area" d={`${LINE}V414H218Z`} fill="url(#hd-a)" />
        <path
          className="hd-draw"
          pathLength="100"
          d={LINE}
          fill="none"
          stroke="url(#hd-m)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle className="hd-ping" cx="600" cy="290" r="9" fill="none" stroke={C.magenta} strokeWidth="2" />
        <circle
          className="hd-end"
          cx="600"
          cy="290"
          r="5.5"
          fill={C.magenta}
          stroke={C.bg}
          strokeWidth="2.5"
        />

        {/* Източници */}
        <rect x="636" y="234" width="228" height="196" rx="14" fill={C.panel} stroke={C.line} />
        <text x="652" y="258" fontSize="13.5" fontWeight="700" fill={C.fg}>
          Източници
        </text>
        <g transform="rotate(-90 750 330)" style={{ transformBox: 'view-box' }}>
          <circle cx="750" cy="330" r="50" fill="none" stroke={C.line} strokeOpacity=".5" strokeWidth="14" />
          {DONUT.map(([share, offset, color], i) => (
            <circle
              key={color}
              className="hd-slice"
              style={{ ...delay(i * 0.25), '--share': share } as CSSProperties}
              cx="750"
              cy="330"
              r="50"
              pathLength="100"
              fill="none"
              stroke={color}
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${share} 100`}
              strokeDashoffset={-offset}
            />
          ))}
        </g>
        <text x="750" y="335" fontSize="16" fontWeight="800" fill={C.fg} textAnchor="middle">
          100%
        </text>
        {['Търсене', 'Директно', 'Социални'].map((label, i) => (
          <g key={label}>
            <circle cx={[654, 718, 790][i]} cy="410" r="4" fill={DONUT[i]![2]} />
            <text x={[663, 727, 799][i]} y="414" fontSize="10.5" fontWeight="500" fill={C.muted}>
              {label}
            </text>
          </g>
        ))}

        {/* Последни заявки */}
        <rect x="204" y="442" width="660" height="126" rx="14" fill={C.panel} stroke={C.line} />
        <text x="220" y="466" fontSize="13.5" fontWeight="700" fill={C.fg}>
          Последни заявки
        </text>
        <rect
          key={`row-${tick}`}
          className="hd-row"
          x="214"
          y="478"
          width="640"
          height="38"
          rx="9"
          fill={C.brand}
          fillOpacity=".1"
        />
        {[
          { name: 'Онлайн магазин', kind: 'Уеб приложение', date: '12.03', done: won },
          { name: 'CRM система', kind: 'Бизнес софтуер', date: '10.03', done: true },
        ].map((row, i) => (
          <g key={row.name}>
            <circle cx="234" cy={497 + i * 40} r="9" fill={i ? 'url(#hd-m)' : 'url(#hd-g)'} />
            <circle cx="234" cy={494.5 + i * 40} r="2.8" fill="#fff" />
            <path d={`M229 ${502 + i * 40}a5 4 0 0 1 10 0Z`} fill="#fff" />
            <text x="252" y={501 + i * 40} fontSize="12" fontWeight="700" fill={C.fg}>
              {row.name}
            </text>
            <text x="450" y={501 + i * 40} fontSize="11.5" fontWeight="500" fill={C.muted}>
              {row.kind}
            </text>
            <text x="630" y={501 + i * 40} fontSize="11.5" fontWeight="500" fill={C.muted}>
              {row.date}
            </text>
            <g key={String(row.done)} className={i === 0 && tick > 0 ? 'hd-status' : undefined}>
              <rect
                x="762"
                y={486 + i * 40}
                width="80"
                height="22"
                rx="11"
                fill={row.done ? C.success : C.warning}
                fillOpacity=".16"
              />
              <text
                x="802"
                y={501 + i * 40}
                fontSize="11"
                fontWeight="700"
                fill={row.done ? C.success : C.warning}
                textAnchor="middle"
              >
                {row.done ? 'Спечелен' : 'В процес'}
              </text>
            </g>
          </g>
        ))}

        {/* Курсор към „+ Нов проект“ */}
        <circle
          className="hd-click"
          cx="822"
          cy="124"
          r="20"
          fill="none"
          stroke={C.magenta}
          strokeWidth="2.5"
        />
        <path
          className="hd-cursor"
          d="m820 120 0 23 6-5.5 4 9 5-2.2-4-8.8 8-.5Z"
          fill="#fff"
          stroke={C.bg}
          strokeWidth="1.5"
        />

        {/* Нова поръчка — пристига с всяко завъртане */}
        <g key={`order-${tick}`} className="hd-pop">
          <rect
            x="6"
            y="372"
            width="164"
            height="96"
            rx="15"
            fill="#1b1645"
            stroke="#fff"
            strokeOpacity=".16"
          />
          <text x="22" y="395" fontSize="11.5" fontWeight="500" fill={C.muted}>
            Нова поръчка
          </text>
          <text x="22" y="418" fontSize="19" fontWeight="800" fill={C.fg}>
            2 480 €
          </text>
          {[12, 18, 14, 23, 17, 27, 21, 30].map((h, i) => (
            <rect
              key={i}
              className="sv-grow"
              style={delay(-i * 0.6)}
              x={22 + i * 16.5}
              y={458 - h}
              width="10"
              height={h}
              rx="3"
              fill="url(#hd-g)"
            />
          ))}
        </g>

        {/* Задача завършена */}
        <g className="hd-notify">
          <rect
            x="700"
            y="6"
            width="214"
            height="62"
            rx="15"
            fill="#1b1645"
            stroke="#fff"
            strokeOpacity=".16"
          />
          <circle cx="730" cy="37" r="15" fill="url(#hd-g)" />
          <circle cx="730" cy="33" r="4.5" fill="#fff" />
          <path d="M722 45a8 6.5 0 0 1 16 0Z" fill="#fff" />
          <text x="755" y="33" fontSize="12" fontWeight="700" fill={C.fg}>
            Задача завършена
          </text>
          <text x="755" y="49" fontSize="10" fontWeight="500" fill={C.muted}>
            Публикуване в продукция
          </text>
          <g className="hd-check">
            <circle cx="894" cy="22" r="9" fill={C.success} />
            <path
              d="m889.8 22.2 3 3 5.2-5.6"
              fill="none"
              stroke="#06281c"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* Тестове: преминали */}
        <rect
          x="14"
          y="582"
          width="250"
          height="74"
          rx="17"
          fill="#1b1645"
          stroke="#fff"
          strokeOpacity=".16"
        />
        <rect x="28" y="596" width="38" height="38" rx="12" fill={C.success} fillOpacity=".75" />
        <path
          className="hd-tick"
          pathLength="100"
          d="m39 615.5 6 6 11-12"
          fill="none"
          stroke="#fff"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text x="80" y="611" fontSize="14" fontWeight="700" fill={C.fg}>
          Тестове: преминали
        </text>
        <text x="80" y="628" fontSize="11.5" fontWeight="500" fill={C.muted}>
          Готово за публикуване
        </text>
        <rect x="28" y="643" width="222" height="4" rx="2" fill="#fff" fillOpacity=".08" />
        <rect className="hd-progress" x="28" y="643" width="222" height="4" rx="2" fill={C.success} />

        {/* Скорост на зареждане */}
        <rect
          x="652"
          y="582"
          width="236"
          height="74"
          rx="17"
          fill="#1b1645"
          stroke="#fff"
          strokeOpacity=".16"
        />
        <text x="668" y="606" fontSize="12.5" fontWeight="600" fill={C.fg}>
          Скорост на зареждане
        </text>
        {[14, 20, 16, 25, 22, 30, 24, 33, 28, 35].map((h, i) => (
          <rect
            key={i}
            className="sv-grow"
            style={delay(-i * 0.45)}
            x={668 + i * 21}
            y={649 - h}
            width="12"
            height={h}
            rx="3"
            fill="url(#hd-m)"
          />
        ))}
      </svg>
    </div>
  );
}
