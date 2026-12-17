import React from 'react'
import ReactEcharts from 'echarts-for-react'
import Handlebars from 'handlebars'
import { Trans } from '@lingui/macro'
import { splitIntoTwoLines } from '../utils'
import { COLORS, SERIES_COLORS } from '../constants'

const PIE_COLORS = [
  '#005B96',
  '#E87722',
  '#2E8B57',
  '#4682B4',
  '#8B4513',
  '#6B8E23',
  '#2F4F4F',
  '#800020',
  '#556B2F',
  '#8B008B',
  '#483D8B',
  '#008080',
]

const isMobile = () => typeof window !== 'undefined' && window.innerWidth < 768

/**
 * Parses chart data pasted from a spreadsheet: the first row holds the series
 * names (its first cell is ignored), each next row a category and its values.
 * Cells are separated by tabs (Excel), semicolons or commas.
 */
export const parseChartData = (text) => {
  const lines = (text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length < 2) return { series: [], categories: [], values: [] }

  const delimiter = lines[0].includes('\t')
    ? '\t'
    : lines[0].includes(';')
    ? ';'
    : ','
  const split = (line) => line.split(delimiter).map((cell) => cell.trim())
  // Thousands separators are only possible when commas don't split cells
  const toNumber = (cell) => {
    const cleaned = delimiter === ',' ? cell : cell.replace(/,/g, '')
    const number = parseFloat(cleaned.replace(/\s/g, ''))
    return Number.isNaN(number) ? null : number
  }

  const series = split(lines[0]).slice(1)
  const rows = lines.slice(1).map(split)
  return {
    series,
    categories: rows.map((row) => row[0]),
    values: series.map((_, i) => rows.map((row) => toNumber(row[i + 1] ?? ''))),
  }
}

const parseColors = (colors) =>
  (colors || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)

const formatNumber = (value, { decimals, thousandsSeparator }) => {
  if (value == null) return '-'
  return thousandsSeparator === false
    ? value.toFixed(decimals)
    : value.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

const withUnit = (text, unit) => (unit ? `${text} ${unit}` : text)

const titleText = (title, titleWrap) => {
  if (!title) return ''
  if (titleWrap === 'never') return title
  return splitIntoTwoLines(title, titleWrap === 'always')
}

// `bold` and `light` set the weight; `heavy` keeps ECharts' default (bolder)
const buildTitle = ({
  title,
  subtitle,
  titleStyle,
  titleWrap,
  titlePosition,
}) => ({
  text: titleText(title, titleWrap),
  left: 'center',
  ...(titlePosition === 'bottom' ? { bottom: 0 } : {}),
  ...(subtitle
    ? {
        subtext: subtitle,
        subtextStyle: {
          fontSize: 14,
          color: COLORS.PRIMARY_DARK_BLUE,
          fontFamily: 'Roboto, Helvetica Neue, sans-serif',
        },
      }
    : {}),
  textStyle: {
    fontSize: isMobile() ? 14 : 18,
    ...(titleStyle === 'bold' ? { fontWeight: 'bold' } : {}),
    ...(titleStyle === 'light' ? { fontWeight: 'normal' } : {}),
    color: titleStyle === 'light' ? '#666' : COLORS.PRIMARY_DARK_BLUE,
  },
})

const buildAxisOption = (chart, data, colors) => {
  const { chartType, yAxisLabel, unit, legendPosition } = chart
  const stacked = chartType === 'stackedBar'
  // Stacked bars list the legend top-down, like the stack
  const legendData = stacked ? [...data.series].reverse() : data.series
  const legend = {
    none: { show: false },
    top: {
      data: legendData,
      top: 35,
      textStyle: { color: COLORS.PRIMARY_DARK_BLUE },
    },
    bottom: {
      data: legendData,
      bottom: 0,
      textStyle: { color: COLORS.PRIMARY_DARK_BLUE },
    },
  }[legendPosition]

  return {
    title: buildTitle(chart),
    tooltip: {
      trigger: 'axis',
      formatter: (params) =>
        `${params[0].name}<br/>` +
        params
          .map((p) =>
            withUnit(
              `${p.marker} ${p.seriesName}: ${formatNumber(p.value, chart)}`,
              unit
            )
          )
          .join('<br/>'),
    },
    legend,
    grid: {
      left: isMobile() ? '18%' : '10%',
      right: '4%',
      top: legendPosition === 'bottom' && isMobile() ? '25%' : '20%',
      bottom: legendPosition === 'bottom' ? '15%' : '12%',
    },
    xAxis: {
      type: 'category',
      data: data.categories,
      axisLabel: { color: COLORS.PRIMARY_DARK_BLUE, fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      name: yAxisLabel || '',
      nameTextStyle: { color: COLORS.PRIMARY_DARK_BLUE, fontSize: 12 },
      axisLabel: { color: COLORS.PRIMARY_DARK_BLUE, fontSize: 12 },
    },
    series: data.series.map((name, i) => ({
      name,
      type: chartType === 'line' ? 'line' : 'bar',
      ...(stacked ? { stack: 'total' } : {}),
      data: data.values[i],
      itemStyle: { color: colors[i % colors.length] },
      ...(chartType === 'line' ? {} : { barMaxWidth: stacked ? 60 : 40 }),
    })),
  }
}

// A pie or donut shows the first series: one slice per category
const slicesOf = (data) =>
  data.categories.map((name, i) => ({ name, value: data.values[0]?.[i] }))

const buildDonutOption = (chart, data, colors) => {
  const slices = slicesOf(data)
  return {
    title: buildTitle(chart),
    tooltip: {
      trigger: 'item',
      formatter: (params) =>
        `${params.name}<br/>${withUnit(
          formatNumber(params.value, chart),
          chart.unit
        )} (${params.percent}%)`,
    },
    legend:
      chart.legendPosition === 'none'
        ? { show: false }
        : {
            orient: 'horizontal',
            [chart.legendPosition]: chart.legendPosition === 'top' ? 60 : 0,
            data: slices.map((d) => d.name),
            textStyle: { color: COLORS.PRIMARY_DARK_BLUE, fontSize: 11 },
          },
    color: colors,
    series: [
      {
        name: data.series[0],
        type: 'pie',
        radius: ['35%', '65%'],
        top: '15%',
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
        label: {
          show: true,
          position: 'inside',
          formatter: '{d}%',
          fontSize: 12,
          color: '#fff',
        },
        labelLine: { show: false },
        data: slices,
      },
    ],
  }
}

const buildPieOption = (chart, data, colors) => ({
  title: buildTitle(chart),
  tooltip: { trigger: 'item', formatter: '{b}: {d}%' },
  legend:
    chart.legendPosition === 'none'
      ? { show: false }
      : {
          orient: 'horizontal',
          // Leave room for a title below the chart
          [chart.legendPosition]:
            chart.legendPosition === 'bottom' &&
            chart.titlePosition === 'bottom'
              ? '12%'
              : 0,
          left: 'center',
          itemWidth: 12,
          itemHeight: 12,
          textStyle: { fontSize: 12, color: COLORS.PRIMARY_DARK_BLUE },
        },
  series: [
    {
      type: 'pie',
      radius: ['0%', '65%'],
      center: ['50%', '40%'],
      data: slicesOf(data).map((slice, i) => ({
        ...slice,
        itemStyle: {
          color: colors[i % colors.length],
          borderColor: '#fff',
          borderWidth: 2,
        },
      })),
      label: {
        show: true,
        formatter: '{d}%',
        fontSize: 12,
        color: COLORS.PRIMARY_DARK_BLUE,
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)',
        },
      },
    },
  ],
})

/**
 * Chart defined in Strapi (country-dashboard.chart-definition). `{{country}}`
 * in the title and subtitle is replaced with the country name.
 */
const CustomChart = ({ chart, countryName }) => {
  if (!chart?.data) return null
  const data = parseChartData(chart.data)
  if (!data.series.length || !data.categories.length) return null

  const fill = (text) =>
    text
      ? Handlebars.compile(text, { noEscape: true })({
          country: countryName || '',
        })
      : text
  const settings = {
    ...chart,
    title: fill(chart.title),
    subtitle: fill(chart.subtitle),
    decimals: chart.decimals ?? 1,
    legendPosition: chart.legendPosition || 'bottom',
    titleWrap: chart.titleWrap || 'mobile',
    titlePosition: chart.titlePosition || 'top',
  }
  const isPie = chart.chartType === 'pie' || chart.chartType === 'donut'
  const customColors = parseColors(chart.colors)
  const colors = customColors.length
    ? customColors
    : isPie
    ? PIE_COLORS
    : SERIES_COLORS
  const buildOption = {
    pie: buildPieOption,
    donut: buildDonutOption,
  }[chart.chartType]
  const option = (buildOption || buildAxisOption)(settings, data, colors)
  const height =
    isMobile() && chart.mobileHeight ? chart.mobileHeight : chart.height || 440

  return (
    <div style={{ position: 'relative' }}>
      <ReactEcharts
        option={option}
        style={{ height: `${height}px`, width: '100%' }}
      />
      {chart.sourceLabel && (
        <div
          style={{
            textAlign: 'left',
            padding: '10px',
            color: COLORS.PRIMARY_DARK_BLUE,
            fontSize: '12px',
          }}
        >
          <Trans>Data source: </Trans>{' '}
          {chart.sourceUrl ? (
            <a
              href={chart.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: COLORS.PRIMARY_DARK_BLUE, fontWeight: 'bold' }}
            >
              {chart.sourceLabel}
            </a>
          ) : (
            <strong>{chart.sourceLabel}</strong>
          )}
        </div>
      )}
    </div>
  )
}

export default CustomChart
