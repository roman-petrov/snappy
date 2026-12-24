/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unnecessary-type-conversion, functional/immutable-data, functional/no-expression-statements, no-duplicate-imports, react/no-array-index-key, unicorn/no-array-reduce, unicorn/no-invalid-file-input-accept */
import type { ReactNode } from "react";

import { _ } from "@snappy/core";
import { Button, Chip, Icon, Spinner, Tap } from "@snappy/ui";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  ImagePlus,
  Info,
  RefreshCw,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { useId, useRef } from "react";

import type {
  StudioAsset,
  StudioBlock,
  StudioChartSpec,
  StudioMemorySuggestion,
  StudioTableSpec,
  StudioTurn,
} from "../core/types";

import styles from "./StudioCanvas.module.scss";

export type StudioCanvasProps = {
  busy?: boolean;
  footer?: ReactNode;
  isLatest?: boolean;
  onAction: (action: string, value: string) => void;
  onMemory?: (suggestion: StudioMemorySuggestion, save: boolean) => void;
  onReportExport?: (format: `csv` | `html`) => void;
  onSuggestion?: (prompt: string) => void;
  onUpload?: (action: string, file: File) => void;
  turn: StudioTurn;
};

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const numberFormat = new Intl.NumberFormat(`ru-RU`, { maximumFractionDigits: 1 });

const formatValue = (value: number, unit?: string) => {
  const formatted = numberFormat.format(value);
  if (unit === `%`) {
    return `${formatted}%`;
  }

  return unit === undefined || unit === `` ? formatted : `${formatted} ${unit}`;
};

const AssetImage = ({ asset }: { asset: StudioAsset }) => {
  const src = asset.svg !== undefined && asset.svg !== `` ? svgUrl(asset.svg) : (asset.src ?? ``);
  if (src === ``) {
    return <span className={styles.assetEmpty}>Нет изображения</span>;
  }

  return <img alt={asset.label} className={styles.assetImage} loading="lazy" src={src} />;
};

// ---------- Charts ----------

const CHART_COLORS = [`#6366f1`, `#0ea5e9`, `#14b8a6`, `#f59e0b`, `#ec4899`, `#8b5cf6`, `#22c55e`, `#ef4444`];

const NiceTicks = (max: number) => {
  if (max <= 0) {
    return [0, 1];
  }
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.ceil(rough / power) * power;

  return [0, step, step * 2, step * 3, step * 4];
};

const ChartDefs = ({
  color,
  fromOpacity,
  gradientId,
  toOpacity,
}: {
  color: string;
  fromOpacity: number;
  gradientId: string;
  toOpacity: number;
}) => (
  <defs>
    <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity={fromOpacity} />
      <stop offset="100%" stopColor={color} stopOpacity={toOpacity} />
    </linearGradient>
  </defs>
);

const ChartGrid = ({
  left,
  plotH,
  right,
  scaleMax,
  ticks,
  top,
  width,
}: {
  left: number;
  plotH: number;
  right: number;
  scaleMax: number;
  ticks: number[];
  top: number;
  width: number;
}) => (
  <>
    {ticks.map(tick => {
      const y = top + plotH - (tick / scaleMax) * plotH;

      return (
        <g key={tick}>
          <line
            stroke="currentColor"
            strokeDasharray="3 5"
            strokeOpacity="0.16"
            x1={left}
            x2={width - right}
            y1={y}
            y2={y}
          />
          <text className={styles.chartTick} textAnchor="end" x={left - 8} y={y + 4}>
            {numberFormat.format(tick)}
          </text>
        </g>
      );
    })}
  </>
);

const BarChart = ({ chart }: { chart: StudioChartSpec }) => {
  const gradientId = useId().replaceAll(/[^\w-]/gu, ``);
  const width = 680;
  const height = 250;
  const left = 52;
  const right = 16;
  const top = 24;
  const bottom = 46;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const items = chart.data.slice(0, 14);
  const max = Math.max(...items.map(item => item.value), 0);
  const ticks = NiceTicks(max);
  const scaleMax = ticks.at(-1) ?? 1;
  const color = chart.color ?? CHART_COLORS[0] ?? `#6366f1`;
  const slot = plotW / Math.max(items.length, 1);
  const barW = Math.min(46, slot * 0.62);

  return (
    <svg aria-label={chart.title} className={styles.chartSvg} role="img" viewBox={`0 0 ${width} ${height}`}>
      <ChartDefs color={color} fromOpacity={1} gradientId={gradientId} toOpacity={0.58} />
      <ChartGrid left={left} plotH={plotH} right={right} scaleMax={scaleMax} ticks={ticks} top={top} width={width} />
      {items.map((item, index) => {
        const barH = scaleMax <= 0 ? 0 : Math.max(2, (item.value / scaleMax) * plotH);
        const x = left + index * slot + (slot - barW) / 2;
        const y = top + plotH - barH;
        const label = item.label.length > 8 ? `${item.label.slice(0, 7)}…` : item.label;

        return (
          <g key={`${item.label}-${index}`}>
            <rect fill={`url(#${gradientId})`} height={barH} rx={Math.min(7, barW / 2)} width={barW} x={x} y={y}>
              <title>{`${item.label}: ${formatValue(item.value, chart.unit)}`}</title>
            </rect>
            {items.length <= 8 && (
              <text className={styles.chartValue} textAnchor="middle" x={x + barW / 2} y={Math.max(12, y - 6)}>
                {numberFormat.format(item.value)}
              </text>
            )}
            <text className={styles.chartLabel} textAnchor="middle" x={x + barW / 2} y={height - bottom + 20}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const LineChart = ({ chart }: { chart: StudioChartSpec }) => {
  const gradientId = useId().replaceAll(/[^\w-]/gu, ``);
  const width = 680;
  const height = 250;
  const left = 48;
  const right = 20;
  const top = 24;
  const bottom = 44;
  const plotW = width - left - right;
  const plotH = height - top - bottom;
  const items = chart.data.slice(0, 24);
  const max = Math.max(...items.map(item => item.value), 0);
  const ticks = NiceTicks(max);
  const scaleMax = ticks.at(-1) ?? 1;
  const color = chart.color ?? CHART_COLORS[1] ?? `#0ea5e9`;
  const stepX = items.length > 1 ? plotW / (items.length - 1) : 0;

  const points = items.map((item, index) => ({
    label: item.label,
    value: item.value,
    x: left + (items.length > 1 ? index * stepX : plotW / 2),
    y: top + plotH - (scaleMax <= 0 ? 0 : (item.value / scaleMax) * plotH),
  }));

  const line = points.map(point => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(` `);
  const area = `${left},${top + plotH} ${line} ${left + plotW},${top + plotH}`;
  const labelEvery = Math.max(1, Math.ceil(items.length / 7));

  return (
    <svg aria-label={chart.title} className={styles.chartSvg} role="img" viewBox={`0 0 ${width} ${height}`}>
      <ChartDefs color={color} fromOpacity={0.3} gradientId={gradientId} toOpacity={0} />
      <ChartGrid left={left} plotH={plotH} right={right} scaleMax={scaleMax} ticks={ticks} top={top} width={width} />
      <polygon fill={`url(#${gradientId})`} points={area} />
      <polyline
        fill="none"
        points={line}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3.5"
      />
      {points.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle cx={point.x} cy={point.y} fill="#fff" r="4.5" stroke={color} strokeWidth="2.5">
            <title>{`${point.label}: ${formatValue(point.value, chart.unit)}`}</title>
          </circle>
          {index % labelEvery === 0 && (
            <text className={styles.chartLabel} textAnchor="middle" x={point.x} y={height - bottom + 20}>
              {point.label.length > 8 ? `${point.label.slice(0, 7)}…` : point.label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
};

const DonutChart = ({ chart }: { chart: StudioChartSpec }) => {
  const items = chart.data.slice(0, 8).filter(item => item.value > 0);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = items.reduce<{ color: string; dash: number; label: string; offset: number; value: number }[]>(
    (accumulator, item, index) => {
      const previous = accumulator.at(-1);
      const offset = previous === undefined ? 0 : previous.offset + previous.dash;
      const share = total <= 0 ? 0 : item.value / total;
      accumulator.push({
        color: CHART_COLORS[index % CHART_COLORS.length] ?? `#6366f1`,
        dash: share * circumference,
        label: item.label,
        offset,
        value: item.value,
      });

      return accumulator;
    },
    [],
  );

  return (
    <div className={styles.donutWrap}>
      <svg aria-label={chart.title} className={styles.donutSvg} role="img" viewBox="0 0 160 160">
        <circle cx="80" cy="80" fill="none" r={radius} stroke="currentColor" strokeOpacity="0.1" strokeWidth="22" />
        {segments.map(segment => (
          <circle
            cx="80"
            cy="80"
            fill="none"
            key={segment.label}
            r={radius}
            stroke={segment.color}
            strokeDasharray={`${Math.max(0, segment.dash - 2)} ${circumference}`}
            strokeDashoffset={-segment.offset}
            strokeWidth="22"
            transform="rotate(-90 80 80)"
          >
            <title>{`${segment.label}: ${formatValue(segment.value, chart.unit)}`}</title>
          </circle>
        ))}
        <text className={styles.donutTotal} textAnchor="middle" x="80" y="78">
          {numberFormat.format(total)}
        </text>
        <text className={styles.donutCaption} textAnchor="middle" x="80" y="96">
          {chart.unit === `%` ? `всего %` : `всего`}
        </text>
      </svg>
      <div className={styles.legend}>
        {segments.map(segment => (
          <div className={styles.legendRow} key={segment.label}>
            <span className={styles.legendDot} style={{ background: segment.color }} />
            <span className={styles.legendLabel}>{segment.label}</span>
            <span className={styles.legendValue}>{formatValue(segment.value, chart.unit)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const StudioChart = ({ chart }: { chart: StudioChartSpec }) => (
  <div className={styles.chart}>
    <div className={styles.chartHead}>
      <div>
        <div className={styles.chartTitle}>{chart.title}</div>
        {chart.subtitle !== undefined && <div className={styles.chartSubtitle}>{chart.subtitle}</div>}
      </div>
    </div>
    {chart.kind === `donut` ? (
      <DonutChart chart={chart} />
    ) : chart.kind === `line` ? (
      <LineChart chart={chart} />
    ) : (
      <BarChart chart={chart} />
    )}
  </div>
);

// ---------- Tables ----------

const DataTable = ({ table }: { table: StudioTableSpec }) => (
  <div className={styles.tableWrap}>
    <table className={styles.table}>
      <thead>
        <tr>
          {table.columns.map(column => (
            <th key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {table.rows.slice(0, 80).map((row, rowIndex) => (
          <tr key={rowIndex}>
            {table.columns.map((column, columnIndex) => (
              <td key={column}>
                {typeof row[columnIndex] === `number`
                  ? numberFormat.format(row[columnIndex])
                  : String(row[columnIndex] ?? ``)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    {table.rows.length > 80 && <div className={styles.tableMore}>Показаны первые 80 строк из {table.rows.length}</div>}
  </div>
);

// ---------- Memory ----------

const MemoryRows = ({
  decisions,
  items,
  onMemory,
}: {
  decisions: Record<string, `dismissed` | `saved`>;
  items: readonly StudioMemorySuggestion[];
  onMemory?: (suggestion: StudioMemorySuggestion, save: boolean) => void;
}) => (
  <div className={styles.memoryList}>
    {items.map(suggestion => {
      const decision = decisions[suggestion.key];

      return (
        <div className={_.cn(styles.memoryCard, decision === `saved` && styles.memorySaved)} key={suggestion.key}>
          <div className={styles.memoryInfo}>
            <span className={styles.memoryCategory}>{suggestion.category}</span>
            <div className={styles.memoryLabel}>{suggestion.label}</div>
            <div className={styles.memoryValue}>{suggestion.value}</div>
          </div>
          {decision === `saved` ? (
            <span className={styles.memoryState}>
              <Icon color="success" icon={Check} size="sm" />
              Сохранено в памяти
            </span>
          ) : decision === `dismissed` ? (
            <span className={styles.memoryStateMuted}>Не сохраняю</span>
          ) : (
            <div className={styles.memoryActions}>
              <Button icon={Check} onClick={() => onMemory?.(suggestion, true)} text="Запомнить" type="primary" />
              <Button onClick={() => onMemory?.(suggestion, false)} text="Не надо" />
            </div>
          )}
        </div>
      );
    })}
  </div>
);

// ---------- Block renderer ----------

const statusTone = (tone?: `info` | `success` | `warning`) => {
  if (tone === `success`) {
    return { className: styles.statusSuccess, icon: Check };
  }
  if (tone === `warning`) {
    return { className: styles.statusWarning, icon: TriangleAlert };
  }

  return { className: styles.statusInfo, icon: Info };
};

const TextBlock = ({ text }: { text: string }) => (
  <div className={styles.textBlock}>
    {text.split(`\n`).map((line, index) => (
      <p key={index}>{line === `` ? `\u00A0` : line}</p>
    ))}
  </div>
);

const UploadBlock = ({
  block,
  busy,
  onUpload,
}: {
  block: Extract<StudioBlock, { type: `upload` }>;
  busy: boolean;
  onUpload?: (action: string, file: File) => void;
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className={styles.upload}>
      <input
        accept={block.accept === `image` ? `image/*` : `.csv,.tsv,.txt`}
        aria-label={`${block.title}: выбрать файл`}
        className={styles.visuallyHidden}
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = ``;
          if (file !== undefined) {
            onUpload?.(block.action, file);
          }
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      <span className={styles.uploadIcon}>
        <Icon icon={block.accept === `image` ? ImagePlus : FileSpreadsheet} size="lg" />
      </span>
      <div className={styles.uploadBody}>
        <div className={styles.uploadTitle}>{block.title}</div>
        <div className={styles.uploadDesc}>{block.description}</div>
      </div>
      <Button
        disabled={busy}
        icon={Upload}
        onClick={() => inputRef.current?.click()}
        text={block.accept === `image` ? `Выбрать фото` : `Выбрать файл`}
        type="primary"
      />
    </div>
  );
};

export const StudioCanvas = ({
  busy = false,
  footer,
  isLatest = false,
  onAction,
  onMemory,
  onReportExport,
  onSuggestion,
  onUpload,
  turn,
}: StudioCanvasProps) => {
  const renderBlock = (block: StudioBlock) => {
    switch (block.type) {
      case `actions`: {
        return (
          <div className={styles.actions} key={block.id}>
            {block.items.map(item => (
              <Button
                disabled={busy || item.disabled === true}
                icon={item.emoji}
                key={item.id}
                onClick={() => onAction(item.id, ``)}
                text={item.label}
                type={item.primary === true ? `primary` : `default`}
              />
            ))}
            {block.hint !== undefined && <span className={styles.actionsHint}>{block.hint}</span>}
          </div>
        );
      }

      case `cards`: {
        return (
          <div className={styles.cardsGrid} key={block.id}>
            {block.items.map(card => {
              const content = (
                <>
                  <div className={styles.cardTop}>
                    <span className={styles.cardEmoji}>{card.emoji ?? `✨`}</span>
                    {card.badge !== undefined && <span className={styles.cardBadge}>{card.badge}</span>}
                  </div>
                  <div className={styles.cardTitle}>{card.title}</div>
                  {card.subtitle !== undefined && <div className={styles.cardSubtitle}>{card.subtitle}</div>}
                  {card.description !== undefined && <p className={styles.cardDesc}>{card.description}</p>}
                  {card.meta !== undefined && card.meta.length > 0 && (
                    <div className={styles.cardMeta}>
                      {card.meta.map(meta => (
                        <span key={meta}>{meta}</span>
                      ))}
                    </div>
                  )}
                  {card.url !== undefined && (
                    <span className={styles.cardLink}>
                      Открыть источник
                      <Icon icon={ArrowUpRight} size="sm" />
                    </span>
                  )}
                </>
              );

              const link =
                card.url !== undefined && /^https?:\/\//u.test(card.url)
                  ? { href: card.url, rel: `noopener noreferrer`, target: `_blank` }
                  : undefined;

              return link === undefined ? (
                <div className={styles.card} key={card.id}>
                  {content}
                </div>
              ) : (
                <Tap cn={styles.card} key={card.id} link={link}>
                  {content}
                </Tap>
              );
            })}
          </div>
        );
      }

      case `choice`: {
        return (
          <div className={styles.choice} key={block.id}>
            <div className={styles.choiceHead}>
              <span className={styles.choicePrompt}>{block.prompt}</span>
              {block.hint !== undefined && <span className={styles.choiceHint}>{block.hint}</span>}
            </div>
            <div className={styles.choiceGrid}>
              {block.options.map(option => {
                const active = block.value === option.id;

                return (
                  <Tap
                    cn={_.cn(styles.choiceCard, active && styles.choiceCardActive)}
                    disabled={busy}
                    key={option.id}
                    onClick={() => onAction(block.action, option.id)}
                  >
                    <div className={styles.choiceTop}>
                      {option.emoji !== undefined && <span className={styles.choiceEmoji}>{option.emoji}</span>}
                      <span className={styles.choiceLabel}>{option.label}</span>
                      {active && (
                        <span className={styles.choiceCheck}>
                          <Icon color="primary" icon={Check} size="sm" />
                        </span>
                      )}
                    </div>
                    {option.swatches !== undefined && (
                      <span className={styles.choiceSwatches}>
                        {option.swatches.map(color => (
                          <span key={color} style={{ background: color }} />
                        ))}
                      </span>
                    )}
                    {option.description !== undefined && (
                      <span className={styles.choiceDesc}>{option.description}</span>
                    )}
                  </Tap>
                );
              })}
            </div>
          </div>
        );
      }

      case `compare`: {
        return (
          <div className={styles.compare} key={block.id}>
            {[block.before, block.after].map((asset, index) => (
              <div className={styles.compareSide} key={asset.id}>
                <div className={styles.compareLabel}>{index === 0 ? `До` : `После`}</div>
                <div className={_.cn(styles.compareFrame, index === 1 && styles.compareAfter)}>
                  <AssetImage asset={asset} />
                </div>
                <div className={styles.compareCaption}>
                  {index === 0 ? asset.label : (asset.description ?? asset.label)}
                </div>
              </div>
            ))}
          </div>
        );
      }

      case `gallery`: {
        return (
          <div className={styles.gallery} key={block.id}>
            {block.action !== undefined && block.hint !== undefined && (
              <div className={styles.galleryHint}>{block.hint}</div>
            )}
            <div className={_.cn(styles.galleryGrid, block.items.length === 1 && styles.gallerySingle)}>
              {block.items.map(asset => {
                const selected = asset.selected === true || turn.selected?.[`concept`] === asset.id;
                const interactive = block.action !== undefined;

                const content = (
                  <>
                    <div
                      className={_.cn(
                        styles.assetFrame,
                        selected && styles.assetSelected,
                        asset.svg !== undefined && styles.assetFrameSvg,
                      )}
                    >
                      <AssetImage asset={asset} />
                      {selected && (
                        <span className={styles.assetCheck}>
                          <Icon icon={Check} size="sm" />
                        </span>
                      )}
                    </div>
                    <div className={styles.assetInfo}>
                      <div className={styles.assetLabel}>{asset.label}</div>
                      {asset.description !== undefined && <div className={styles.assetDesc}>{asset.description}</div>}
                      {asset.meta !== undefined && asset.meta.length > 0 && (
                        <div className={styles.assetMeta}>
                          {asset.meta.map(meta => (
                            <span key={meta}>{meta}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                );

                return interactive ? (
                  <Tap
                    cn={_.cn(styles.assetCard, selected && styles.assetCardSelected)}
                    key={asset.id}
                    onClick={() => onAction(block.action ?? ``, asset.id)}
                  >
                    {content}
                  </Tap>
                ) : (
                  <div className={styles.assetCard} key={asset.id}>
                    {content}
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case `heading`: {
        return (
          <header className={styles.heading} key={block.id}>
            <h2 className={styles.headingTitle}>{block.title}</h2>
            {block.subtitle !== undefined && <p className={styles.headingSubtitle}>{block.subtitle}</p>}
          </header>
        );
      }

      case `memory`: {
        const items = turn.memories ?? block.items;

        return (
          <div className={styles.memory} key={block.id}>
            <div className={styles.memoryHead}>
              <Icon color="primary" icon={Info} size="sm" />
              <span className={styles.memoryTitle}>{block.title ?? `Запомнить?`}</span>
            </div>
            <MemoryRows decisions={turn.memoryDecisions ?? {}} items={items} onMemory={onMemory} />
          </div>
        );
      }

      case `report`: {
        return (
          <section className={styles.report} key={block.id}>
            <div className={styles.reportHead}>
              <div>
                {block.badge !== undefined && <span className={styles.reportBadge}>{block.badge}</span>}
                <h3 className={styles.reportTitle}>{block.title}</h3>
                <p className={styles.reportSummary}>{block.summary}</p>
              </div>
              <div className={styles.reportExport}>
                <Button disabled={busy} icon={Download} onClick={() => onReportExport?.(`csv`)} text="CSV" />
                <Button
                  disabled={busy}
                  icon={FileSpreadsheet}
                  onClick={() => onReportExport?.(`html`)}
                  text="Отчёт HTML"
                />
              </div>
            </div>
            {block.chart !== undefined && <StudioChart chart={block.chart} />}
            <div className={styles.insights}>
              <div className={styles.sectionLabel}>Главное</div>
              <ul>
                {block.insights.map((insight, index) => (
                  <li key={index}>{insight}</li>
                ))}
              </ul>
            </div>
            {block.table !== undefined && (
              <div className={styles.reportTable}>
                <div className={styles.sectionLabel}>Таблица</div>
                <DataTable table={block.table} />
              </div>
            )}
            {block.caveats !== undefined && block.caveats.length > 0 && (
              <ul className={styles.caveats}>
                {block.caveats.map(caveat => (
                  <li key={caveat}>{caveat}</li>
                ))}
              </ul>
            )}
          </section>
        );
      }

      case `sources`: {
        return (
          <div className={styles.sources} key={block.id}>
            <div className={styles.sectionLabel}>Источники</div>
            <div className={styles.sourceList}>
              {block.items.map(source => (
                <Tap
                  cn={styles.source}
                  key={source.url}
                  link={{ href: source.url, rel: `noopener noreferrer`, target: `_blank` }}
                >
                  <span className={styles.sourceTitle}>{source.title}</span>
                  <span className={styles.sourceUrl}>{source.url.replace(/^https?:\/\//u, ``).slice(0, 70)}</span>
                  {source.note !== undefined && <span className={styles.sourceNote}>{source.note}</span>}
                  <Icon icon={ExternalLink} size="sm" />
                </Tap>
              ))}
            </div>
          </div>
        );
      }

      case `spec`: {
        return (
          <div className={styles.spec} key={block.id}>
            {block.title !== undefined && <div className={styles.sectionLabel}>{block.title}</div>}
            <div className={styles.specGrid}>
              {block.items.map(item => (
                <div className={styles.specRow} key={item.label}>
                  <span className={styles.specLabel}>{item.label}</span>
                  <span className={styles.specValue}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case `status`: {
        const tone = statusTone(block.tone);

        return (
          <div className={_.cn(styles.status, tone.className)} key={block.id}>
            <Icon icon={tone.icon} size="sm" />
            <span>{block.text}</span>
          </div>
        );
      }

      case `swatches`: {
        return (
          <div className={styles.swatches} key={block.id}>
            {block.label !== undefined && <div className={styles.choicePrompt}>{block.label}</div>}
            <div className={styles.swatchGrid}>
              {block.colors.map(color => {
                const id = color.id ?? color.hex;
                const active = block.selected === id || block.selected === color.hex;
                const dots = color.colors ?? [color.hex];

                return (
                  <Tap
                    cn={_.cn(styles.swatchCard, active && styles.swatchCardActive)}
                    disabled={busy}
                    key={id}
                    onClick={() => onAction(block.action, id)}
                  >
                    <span className={styles.swatchDots}>
                      {dots.slice(0, 4).map(hex => (
                        <span key={hex} style={{ background: hex }} />
                      ))}
                    </span>
                    <span className={styles.swatchName}>{color.name}</span>
                    {active && <Icon color="primary" icon={Check} size="sm" />}
                  </Tap>
                );
              })}
            </div>
          </div>
        );
      }

      case `table`: {
        return (
          <div className={styles.tableBlock} key={block.id}>
            {block.title !== undefined && <div className={styles.sectionLabel}>{block.title}</div>}
            <DataTable table={{ columns: block.columns, rows: block.rows }} />
          </div>
        );
      }

      case `text`: {
        return <TextBlock key={block.id} text={block.text} />;
      }

      case `upload`: {
        return <UploadBlock block={block} busy={busy} key={block.id} onUpload={onUpload} />;
      }

      default: {
        return undefined;
      }
    }
  };

  return (
    <div className={styles.root}>
      {turn.blocks.map(renderBlock)}
      {busy && (
        <div className={styles.working}>
          <Spinner size="sm" />
          <span>Обновляю канвас…</span>
        </div>
      )}
      {footer}
      {turn.status === `error` && (
        <div className={_.cn(styles.status, styles.statusWarning)}>
          <Icon icon={AlertCircle} size="sm" />
          <span>{turn.error ?? `Что-то пошло не так. Попробуйте ещё раз.`}</span>
        </div>
      )}
      {isLatest && turn.status === `ready` && turn.suggestions !== undefined && turn.suggestions.length > 0 && (
        <div className={styles.suggestions}>
          <span className={styles.suggestionsLabel}>
            <Icon icon={RefreshCw} size="sm" />
            Продолжить
          </span>
          <div className={styles.suggestionChips}>
            {turn.suggestions.map(suggestion => (
              <Chip
                color="soft"
                disabled={busy}
                key={suggestion}
                onClick={() => onSuggestion?.(suggestion)}
                text={suggestion}
                tip={suggestion}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
