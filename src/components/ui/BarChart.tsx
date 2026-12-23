import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Line, Text as SvgText, G } from 'react-native-svg';
import { Colors, Spacing, Typography } from '../../theme';

export interface BarChartDataPoint {
  label: string;   // e.g. 'Jan', 'Feb'
  receivable: number;
  payable: number;
}

interface BarChartProps {
  data: BarChartDataPoint[];
  height?: number;
  currencySymbol?: string;
}

const BAR_WIDTH_RATIO = 0.3; // each bar takes 30% of its slot
const AXIS_PADDING_LEFT = 48;
const AXIS_PADDING_BOTTOM = 28;
const AXIS_PADDING_TOP = 16;

export function MonthlyBarChart({ data, height = 200, currencySymbol = '' }: BarChartProps) {
  if (data.length === 0) {
    return (
      <View style={[styles.empty, { height }]}>
        <Text style={styles.emptyText}>No data for this period</Text>
      </View>
    );
  }

  const chartWidth = 320;
  const chartHeight = height;
  const plotWidth = chartWidth - AXIS_PADDING_LEFT;
  const plotHeight = chartHeight - AXIS_PADDING_BOTTOM - AXIS_PADDING_TOP;

  const maxVal = Math.max(
    ...data.flatMap((d) => [d.receivable, d.payable]),
    1
  );

  const slotWidth = plotWidth / data.length;
  const barWidth = slotWidth * BAR_WIDTH_RATIO;
  const gap = barWidth * 0.3;

  // Y-axis labels — 4 ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: AXIS_PADDING_TOP + plotHeight * (1 - ratio),
  }));

  const toY = (val: number) =>
    AXIS_PADDING_TOP + plotHeight * (1 - val / maxVal);

  const toBarH = (val: number) => plotHeight * (val / maxVal);

  const formatK = (v: number) =>
    v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v);

  return (
    <View style={styles.container}>
      <Svg width={chartWidth} height={chartHeight}>
        {/* Y-axis grid lines + labels */}
        {yTicks.map((tick) => (
          <G key={tick.value}>
            <Line
              x1={AXIS_PADDING_LEFT}
              y1={tick.y}
              x2={chartWidth}
              y2={tick.y}
              stroke={Colors.border}
              strokeWidth={0.5}
              strokeDasharray="4 4"
            />
            <SvgText
              x={AXIS_PADDING_LEFT - 4}
              y={tick.y + 4}
              fontSize={9}
              fill={Colors.textSubtle}
              textAnchor="end"
            >
              {formatK(tick.value)}
            </SvgText>
          </G>
        ))}

        {/* Bars */}
        {data.map((d, i) => {
          const slotX = AXIS_PADDING_LEFT + i * slotWidth;
          const recH = Math.max(toBarH(Math.max(d.receivable, 0)), 0);
          const payH = Math.max(toBarH(Math.max(d.payable, 0)), 0);
          const recX = slotX + slotWidth / 2 - barWidth - gap / 2;
          const payX = slotX + slotWidth / 2 + gap / 2;

          return (
            <G key={i}>
              {/* Receivable bar (green) */}
              {recH > 0 && (
                <Rect
                  x={recX}
                  y={toY(Math.max(d.receivable, 0))}
                  width={barWidth}
                  height={recH}
                  fill={Colors.positive}
                  opacity={0.85}
                  rx={2}
                />
              )}
              {/* Payable bar (red) */}
              {payH > 0 && (
                <Rect
                  x={payX}
                  y={toY(Math.max(d.payable, 0))}
                  width={barWidth}
                  height={payH}
                  fill={Colors.negative}
                  opacity={0.85}
                  rx={2}
                />
              )}
              {/* X-axis label */}
              <SvgText
                x={slotX + slotWidth / 2}
                y={chartHeight - 6}
                fontSize={9}
                fill={Colors.textSubtle}
                textAnchor="middle"
              >
                {d.label}
              </SvgText>
            </G>
          );
        })}

        {/* X axis line */}
        <Line
          x1={AXIS_PADDING_LEFT}
          y1={AXIS_PADDING_TOP + plotHeight}
          x2={chartWidth}
          y2={AXIS_PADDING_TOP + plotHeight}
          stroke={Colors.border}
          strokeWidth={1}
        />
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.positive }]} />
          <Text style={styles.legendText}>Receivable</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.negative }]} />
          <Text style={styles.legendText}>Payable</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center' },
  emptyText: { ...Typography.caption, color: Colors.textSubtle },
  legend: {
    flexDirection: 'row',
    gap: Spacing.lg,
    marginTop: Spacing.sm,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { ...Typography.micro, color: Colors.textMuted },
});
