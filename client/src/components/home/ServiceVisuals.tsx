import type { CSSProperties, ReactNode } from 'react';

/**
 * Малки анимирани сценки за картите на услугите — чист SVG + CSS (styles/service-visuals.css).
 * Изборът е по иконата на услугата, която се задава от админ панела; за други икони има обща сценка.
 */
const C = {
  panel: '#1b1645',
  panel2: '#251e5a',
  line: 'rgba(255,255,255,.12)',
  soft: 'rgba(255,255,255,.16)',
  text: 'rgba(237,235,250,.75)',
  brand: '#8b5cf6',
  magenta: '#e879f9',
  electric: '#3b82f6',
  cyan: '#22d3ee',
  success: '#34d399',
  warning: '#fbbf24',
};
const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

function Svg({ w, h, id, children }: { w: number; h: number; id: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="sv size-full" fill="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={C.brand} />
          <stop offset="1" stopColor={C.electric} />
        </linearGradient>
        <linearGradient id={`${id}-m`} x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#a78bfa" />
          <stop offset="1" stopColor={C.magenta} />
        </linearGradient>
      </defs>
      {children}
    </svg>
  );
}

/** 01 — уебсайт, който се сглобява блок по блок, и курсор, който натиска бутона. */
function Website() {
  return (
    <Svg w={560} h={392} id="sv-web">
      <rect x="10" y="10" width="540" height="282" rx="18" fill={C.panel} stroke={C.line} />
      <path d="M10 46h540" stroke={C.line} />
      <circle cx="32" cy="28" r="5" fill="#f87171" />
      <circle cx="50" cy="28" r="5" fill={C.warning} />
      <circle cx="68" cy="28" r="5" fill={C.success} />
      <rect x="180" y="19" width="200" height="18" rx="9" fill={C.panel2} />
      <g className="sv-build" style={delay(0)}>
        <circle cx="46" cy="68" r="8" fill="url(#sv-web-g)" />
        <rect x="396" y="64" width="36" height="7" rx="3.5" fill={C.soft} />
        <rect x="442" y="64" width="36" height="7" rx="3.5" fill={C.soft} />
        <rect x="488" y="64" width="36" height="7" rx="3.5" fill={C.soft} />
      </g>
      <g className="sv-build" style={delay(0.35)}>
        <rect x="38" y="96" width="214" height="18" rx="6" fill="url(#sv-web-m)" />
        <rect x="38" y="122" width="150" height="18" rx="6" fill="url(#sv-web-m)" />
      </g>
      <g className="sv-build" style={delay(0.65)}>
        <rect x="38" y="152" width="196" height="7" rx="3.5" fill={C.soft} />
        <rect x="38" y="166" width="160" height="7" rx="3.5" fill={C.soft} />
      </g>
      <g className="sv-build" style={delay(0.95)}>
        <rect x="38" y="184" width="104" height="26" rx="13" fill="url(#sv-web-g)" />
        <rect x="64" y="194" width="52" height="6" rx="3" fill="#fff" fillOpacity=".9" />
      </g>
      <g className="sv-build" style={delay(1.25)}>
        <rect x="300" y="90" width="224" height="122" rx="14" fill={C.panel2} stroke={C.line} />
        <circle cx="474" cy="122" r="15" fill={C.warning} fillOpacity=".85" />
        <path
          d="M300 198v-14l54-46 40 34 34-28 96 58v-4a14 14 0 0 1-14 14H314a14 14 0 0 1-14-14Z"
          fill="url(#sv-web-g)"
          fillOpacity=".75"
        />
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} className="sv-build" style={delay(1.55 + i * 0.2)}>
          <rect x={38 + i * 166} y="228" width="154" height="50" rx="11" fill={C.panel2} stroke={C.line} />
          <rect
            x={50 + i * 166}
            y="240"
            width="26"
            height="26"
            rx="8"
            fill={[C.brand, C.magenta, C.electric][i]}
            fillOpacity=".8"
          />
          <rect x={86 + i * 166} y="243" width="74" height="7" rx="3.5" fill={C.soft} />
          <rect x={86 + i * 166} y="257" width="50" height="7" rx="3.5" fill={C.soft} />
        </g>
      ))}
      {/* Мобилната версия на същия сайт */}
      <g className="sv-build" style={delay(2.3)}>
        <rect
          x="414"
          y="176"
          width="116"
          height="208"
          rx="20"
          fill="#120e2e"
          stroke="rgba(255,255,255,.28)"
          strokeWidth="1.5"
        />
        <rect x="456" y="185" width="32" height="7" rx="3.5" fill={C.panel2} />
        <rect x="426" y="204" width="92" height="52" rx="10" fill={C.panel2} />
        <path
          d="M426 248v-6l24-20 16 14 14-12 38 24a8 8 0 0 1-8 8h-76a8 8 0 0 1-8-8Z"
          fill="url(#sv-web-g)"
          fillOpacity=".8"
        />
        <rect x="426" y="268" width="84" height="10" rx="5" fill="url(#sv-web-m)" />
        <rect x="426" y="286" width="92" height="6" rx="3" fill={C.soft} />
        <rect x="426" y="298" width="66" height="6" rx="3" fill={C.soft} />
        <rect x="426" y="316" width="92" height="22" rx="11" fill="url(#sv-web-g)" />
        <rect x="452" y="324" width="40" height="6" rx="3" fill="#fff" fillOpacity=".9" />
        <rect x="426" y="350" width="42" height="20" rx="7" fill={C.panel2} />
        <rect x="476" y="350" width="42" height="20" rx="7" fill={C.panel2} />
      </g>
      {/* Резултатът в търсачката */}
      <g className="sv-build" style={delay(2.7)}>
        <rect x="38" y="308" width="352" height="70" rx="16" fill="#120e2e" stroke="rgba(255,255,255,.2)" />
        <circle cx="70" cy="340" r="10" stroke={C.cyan} strokeWidth="4" />
        <path d="m78 348 8 8" stroke={C.cyan} strokeWidth="4" strokeLinecap="round" />
        <rect x="108" y="325" width="176" height="10" rx="5" fill="url(#sv-web-m)" />
        <rect x="108" y="343" width="220" height="6" rx="3" fill={C.soft} />
        <rect x="108" y="355" width="150" height="6" rx="3" fill={C.soft} />
        <circle cx="362" cy="343" r="12" fill={C.success} fillOpacity=".2" />
        <path
          d="m356 343 4.500 4.500 7.500-8.500"
          stroke={C.success}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle className="sv-click" cx="124" cy="202" r="20" stroke={C.magenta} strokeWidth="2.5" />
      <path
        className="sv-cursor"
        d="m122 198 0 24 6-5.5 4 9 5-2.2-4-8.8 8-.5Z"
        fill="#fff"
        stroke="#0b0a1a"
        strokeWidth="1.5"
      />
    </Svg>
  );
}

/** 02 — продукт, който отлита в количката. */
function Shop() {
  const shapes = [
    <path key="a" d="M46 98h28l5 34H41Z" fill={C.electric} fillOpacity=".8" />,
    <rect key="b" x="136" y="96" width="32" height="36" rx="8" fill="url(#sv-shop-g)" />,
    <circle key="c" cx="244" cy="114" r="18" fill={C.cyan} fillOpacity=".7" />,
  ];
  return (
    <Svg w={320} h={200} id="sv-shop">
      {shapes.map((shape, i) => (
        <g key={i}>
          <rect x={18 + i * 92} y="76" width="84" height="112" rx="14" fill={C.panel} stroke={C.line} />
          {shape}
          <rect x={30 + i * 92} y="148" width="52" height="7" rx="3.5" fill={C.soft} />
          <rect x={30 + i * 92} y="164" width="30" height="9" rx="4.5" fill={C.brand} />
        </g>
      ))}
      <rect
        className="sv-fly"
        x="136"
        y="96"
        width="32"
        height="36"
        rx="8"
        fill="url(#sv-shop-g)"
        stroke="#fff"
        strokeOpacity=".5"
      />
      <circle cx="262" cy="36" r="24" fill={C.panel2} stroke={C.line} />
      <path
        d="M250 27h5l4 14h13l3-10h-18"
        stroke={C.text}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="261" cy="47" r="2.2" fill={C.text} />
      <circle cx="271" cy="47" r="2.2" fill={C.text} />
      <circle className="sv-bump" cx="281" cy="20" r="8" fill={C.magenta} />
      <rect x="18" y="28" width="120" height="16" rx="8" fill={C.panel2} stroke={C.line} />
      <circle cx="30" cy="36" r="3" stroke={C.text} strokeWidth="1.5" />
    </Svg>
  );
}

/** 03 — код, който се изписва ред по ред. */
function CodeEditor() {
  const rows: [number, number, string][][] = [
    [
      [0, 26, C.magenta],
      [32, 54, C.text],
      [92, 18, C.brand],
    ],
    [
      [14, 34, C.cyan],
      [54, 62, C.success],
    ],
    [
      [14, 22, C.magenta],
      [42, 40, C.text],
      [88, 44, C.warning],
    ],
    [
      [28, 58, C.text],
      [92, 26, C.cyan],
    ],
    [[0, 18, C.brand]],
  ];
  return (
    <Svg w={240} h={130} id="sv-code">
      <rect x="6" y="6" width="228" height="118" rx="14" fill={C.panel} stroke={C.line} />
      <path d="M38 6v118" stroke={C.line} />
      {rows.map((row, r) => (
        <g key={r}>
          <rect x="18" y={24 + r * 20} width="8" height="5" rx="2.5" fill={C.soft} />
          <g className="sv-type" style={delay(r * 0.55)}>
            {row.map(([x, w, fill]) => (
              <rect
                key={x}
                x={52 + x}
                y={23 + r * 20}
                width={w}
                height="7"
                rx="3.5"
                fill={fill}
                fillOpacity=".85"
              />
            ))}
          </g>
        </g>
      ))}
      <rect className="sv-caret" x="76" y="100" width="2.5" height="13" rx="1" fill={C.magenta} />
    </Svg>
  );
}

/** 04 — уеб приложение: активният раздел се сменя, графиките „дишат“. */
function WebApp() {
  return (
    <Svg w={240} h={130} id="sv-app">
      <rect x="6" y="6" width="228" height="118" rx="14" fill={C.panel} stroke={C.line} />
      <path d="M66 6v118" stroke={C.line} />
      <circle cx="24" cy="24" r="6" fill="url(#sv-app-g)" />
      <rect className="sv-tab" x="13" y="41" width="46" height="16" rx="6" fill={C.brand} fillOpacity=".55" />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="20"
          y={46 + i * 20}
          width={[32, 26, 30, 22][i]}
          height="6"
          rx="3"
          fill={C.text}
          fillOpacity=".55"
        />
      ))}
      <rect x="78" y="18" width="68" height="34" rx="9" fill={C.panel2} />
      <rect x="154" y="18" width="68" height="34" rx="9" fill={C.panel2} />
      <rect x="87" y="26" width="24" height="5" rx="2.5" fill={C.soft} />
      <rect x="87" y="37" width="40" height="7" rx="3.5" fill="url(#sv-app-m)" />
      <rect x="163" y="26" width="24" height="5" rx="2.5" fill={C.soft} />
      <rect x="163" y="37" width="32" height="7" rx="3.5" fill={C.cyan} />
      <rect x="78" y="60" width="144" height="54" rx="9" fill={C.panel2} />
      {[22, 34, 26, 40, 30, 38, 24].map((h, i) => (
        <rect
          key={i}
          className="sv-grow"
          style={delay(-i * 0.7)}
          x={90 + i * 18}
          y={108 - h}
          width="10"
          height={h}
          rx="3"
          fill="url(#sv-app-g)"
        />
      ))}
    </Svg>
  );
}

/** 05 — CRM: сделката минава през етапите и завършва успешно. */
function Crm() {
  return (
    <Svg w={320} h={200} id="sv-crm">
      {[C.electric, C.brand, C.success].map((color, i) => (
        <g key={i}>
          <rect x={14 + i * 98} y="12" width="90" height="178" rx="13" fill={C.panel} stroke={C.line} />
          <circle cx={28 + i * 98} cy="28" r="4" fill={color} />
          <rect x={38 + i * 98} y="25" width="40" height="6" rx="3" fill={C.soft} />
          {(i === 1 ? [98] : [98, 142]).map((y) => (
            <g key={y}>
              <rect x={22 + i * 98} y={y} width="74" height="36" rx="9" fill={C.panel2} />
              <circle cx={35 + i * 98} cy={y + 18} r="6" fill={color} fillOpacity=".6" />
              <rect x={47 + i * 98} y={y + 11} width="38" height="5" rx="2.5" fill={C.soft} />
              <rect x={47 + i * 98} y={y + 21} width="26" height="5" rx="2.5" fill={C.soft} />
            </g>
          ))}
        </g>
      ))}
      <g className="sv-deal">
        <rect
          x="218"
          y="46"
          width="74"
          height="42"
          rx="10"
          fill="url(#sv-crm-g)"
          stroke="#fff"
          strokeOpacity=".35"
        />
        <circle cx="232" cy="67" r="7" fill="#fff" fillOpacity=".9" />
        <rect x="245" y="57" width="36" height="6" rx="3" fill="#fff" fillOpacity=".85" />
        <rect x="245" y="69" width="24" height="6" rx="3" fill="#fff" fillOpacity=".5" />
      </g>
      <g className="sv-won">
        <circle cx="291" cy="47" r="10" fill={C.success} />
        <path
          d="m286.500 47.200 3.200 3.200 5.600-6"
          stroke="#06281c"
          strokeWidth="2.400"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </Svg>
  );
}

/** 06 — телефон с пристигащо известие. */
function Phone() {
  return (
    <Svg w={240} h={130} id="sv-phone">
      <circle className="sv-wave" cx="120" cy="62" r="62" stroke={C.brand} strokeWidth="1.5" />
      <circle
        className="sv-wave"
        style={delay(0.35)}
        cx="120"
        cy="62"
        r="62"
        stroke={C.magenta}
        strokeWidth="1.500"
      />
      <rect x="80" y="6" width="80" height="150" rx="16" fill={C.panel} stroke={C.soft} strokeWidth="1.500" />
      <rect x="108" y="12" width="24" height="6" rx="3" fill="#0b0a1a" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          x={91 + (i % 3) * 21}
          y={66 + Math.floor(i / 3) * 24}
          width="16"
          height="16"
          rx="5"
          fill={[C.brand, C.electric, C.magenta, C.cyan, C.success, C.warning][i]}
          fillOpacity=".6"
        />
      ))}
      <g className="sv-notify">
        <rect x="62" y="28" width="116" height="30" rx="10" fill={C.panel2} stroke="rgba(255,255,255,.25)" />
        <rect x="69" y="35" width="16" height="16" rx="5" fill="url(#sv-phone-g)" />
        <rect x="93" y="37" width="58" height="5" rx="2.500" fill={C.text} />
        <rect x="93" y="47" width="40" height="5" rx="2.500" fill={C.soft} />
        <circle cx="168" cy="43" r="3" fill={C.magenta} />
      </g>
    </Svg>
  );
}

/** 07 — данни, които текат между системите. */
function Automation() {
  const paths = [
    'M50 34C86 34 86 65 104 65',
    'M50 96C86 96 86 65 104 65',
    'M136 65C158 65 156 34 190 34',
    'M136 65C158 65 156 96 190 96',
  ];
  const nodes: [number, number, string][] = [
    [36, 34, C.electric],
    [36, 96, C.cyan],
    [204, 34, C.magenta],
    [204, 96, C.success],
  ];
  return (
    <Svg w={240} h={130} id="sv-auto">
      {paths.map((d, i) => (
        <g key={d}>
          <path d={d} stroke={C.soft} strokeWidth="2" />
          <path
            className="sv-flow"
            style={delay(i < 2 ? -i * 0.6 : 1 + i * 0.4 - 3)}
            d={d}
            stroke={i < 2 ? C.cyan : C.magenta}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ))}
      {nodes.map(([x, y, color], i) => (
        <g key={i} className="sv-node" style={delay(-i * 0.5)}>
          <rect
            x={x - 17}
            y={y - 17}
            width="34"
            height="34"
            rx="11"
            fill={C.panel}
            stroke={color}
            strokeOpacity=".7"
            strokeWidth="1.500"
          />
          <rect x={x - 8} y={y - 6} width="16" height="4" rx="2" fill={color} />
          <rect x={x - 8} y={y + 2} width="10" height="4" rx="2" fill={color} fillOpacity=".6" />
        </g>
      ))}
      <circle cx="120" cy="65" r="21" fill="url(#sv-auto-g)" />
      <g className="sv-turn">
        <circle cx="120" cy="65" r="8" stroke="#fff" strokeWidth="3" />
        <path
          d="M120 51v5M120 74v5M106 65h5M129 65h5M110.100 55.100l3.500 3.500M126.400 71.400l3.500 3.500M129.900 55.100l-3.500 3.500M113.600 71.400l-3.500 3.500"
          stroke="#fff"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    </Svg>
  );
}

/** 08 — наблюдение: пулсът на системата и статуси „всичко работи“. */
function Support() {
  return (
    <Svg w={320} h={200} id="sv-sup">
      <rect x="14" y="14" width="292" height="104" rx="15" fill={C.panel} stroke={C.line} />
      <path d="M14 48h292M14 83h292M87 14v104M160 14v104M233 14v104" stroke="rgba(255,255,255,.05)" />
      <path
        d="M26 72h52l10-18 14 40 14-58 14 50 9-14h48l10-18 14 40 14-58 14 50 9-14h32"
        stroke={C.success}
        strokeOpacity=".18"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        className="sv-pulse-line"
        pathLength="100"
        d="M26 72h52l10-18 14 40 14-58 14 50 9-14h48l10-18 14 40 14-58 14 50 9-14h32"
        stroke={C.success}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={14 + i * 99} y="130" width="94" height="54" rx="13" fill={C.panel} stroke={C.line} />
          <circle
            className="sv-dot"
            style={delay(-i * 0.6)}
            cx={30 + i * 99}
            cy="148"
            r="5"
            fill={C.success}
          />
          <rect x={42 + i * 99} y="145" width={[44, 36, 48][i]} height="6" rx="3" fill={C.soft} />
          <rect x={26 + i * 99} y="165" width="70" height="6" rx="3" fill={C.panel2} />
          <rect
            className="sv-type"
            style={delay(i * 0.5)}
            x={26 + i * 99}
            y="165"
            width={[62, 54, 66][i]}
            height="6"
            rx="3"
            fill="url(#sv-sup-g)"
          />
        </g>
      ))}
    </Svg>
  );
}

function Generic() {
  return (
    <Svg w={240} h={130} id="sv-gen">
      <circle cx="120" cy="65" r="54" stroke={C.line} strokeWidth="1.500" />
      <circle cx="120" cy="65" r="34" stroke={C.soft} strokeWidth="1.500" strokeDasharray="4 6" />
      <g className="sv-turn">
        <circle cx="120" cy="65" r="54" stroke="transparent" />
        <circle cx="174" cy="65" r="6" fill={C.magenta} />
        <circle cx="66" cy="65" r="5" fill={C.cyan} />
      </g>
      <rect x="102" y="47" width="36" height="36" rx="12" fill="url(#sv-gen-g)" />
    </Svg>
  );
}

const VISUALS: Record<string, () => ReactNode> = {
  globe: Website,
  'shopping-cart': Shop,
  code: CodeEditor,
  'app-window': WebApp,
  'layout-dashboard': Crm,
  smartphone: Phone,
  workflow: Automation,
  'life-buoy': Support,
};

export function ServiceVisual({ icon }: { icon: string }) {
  const Visual = VISUALS[icon] ?? Generic;
  return <Visual />;
}
