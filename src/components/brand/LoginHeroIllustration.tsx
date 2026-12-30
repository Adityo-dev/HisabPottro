import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { useAppTheme } from '@/lib/theme';

export function LoginHeroIllustration() {
  const { colors } = useAppTheme();

  const surface = colors.heroSurface;
  const lineMuted = colors.heroTextMuted;
  const cream = colors.isDark ? '#23282E' : '#F4F3EE';
  const paper = colors.isDark ? '#1A1E23' : '#FFFFFF';
  const ink = colors.isDark ? '#E4E7EB' : colors.heroBg;
  const lime = colors.heroAccent;
  const forest = colors.heroBg;
  const amber = colors.isDark ? colors.warning : '#D97706';

  return (
    <View style={styles.container}>
      <Svg
        width={320}
        height={138}
        viewBox="0 0 320 138"
        accessibilityLabel="হিসাবপত্তর দোকানের হিসাব ও রসিদ ইলাস্ট্রেশন"
      >
        {/* Subtle tonal backdrop circle inspired by flat editorial systems */}
        <Circle
          cx={160}
          cy={72}
          r={60}
          fill={surface}
          stroke={colors.heroBorder}
          strokeWidth={1}
        />

        {/* Quiet architectural tick marks */}
        <Line x1={48} y1={34} x2={56} y2={34} stroke={lime} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={52} y1={30} x2={52} y2={38} stroke={lime} strokeWidth={1.5} strokeLinecap="round" />
        <Circle cx={268} cy={36} r={3.5} fill="none" stroke={lineMuted} strokeWidth={1.5} />
        <Line x1={68} y1={118} x2={252} y2={118} stroke={colors.heroBorder} strokeWidth={1.5} strokeLinecap="round" />

        {/* Left retail goods shelf block */}
        <G>
          <Rect
            x={42}
            y={72}
            width={46}
            height={46}
            rx={4}
            fill={surface}
            stroke={lineMuted}
            strokeWidth={1.5}
          />
          <Rect x={48} y={78} width={16} height={18} rx={2} fill={cream} />
          <Rect x={50} y={81} width={12} height={3} rx={1} fill={ink} />
          <Rect x={68} y={78} width={14} height={18} rx={2} fill={amber} />
          <Rect x={48} y={100} width={34} height={12} rx={2} fill={lime} />
          <Line x1={52} y1={106} x2={68} y2={106} stroke={forest} strokeWidth={1.5} strokeLinecap="round" />
        </G>

        {/* Center open Bengali ledger book */}
        <G>
          <Rect
            x={102}
            y={46}
            width={116}
            height={72}
            rx={5}
            fill={cream}
            stroke={colors.isDark ? colors.heroBorder : forest}
            strokeWidth={1.5}
          />
          {/* Left ledger page */}
          <Rect x={108} y={52} width={48} height={60} rx={3} fill={paper} />
          <Line x1={115} y1={63} x2={148} y2={63} stroke={ink} strokeWidth={2} strokeLinecap="round" />
          <Line x1={115} y1={73} x2={144} y2={73} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={115} y1={82} x2={148} y2={82} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={115} y1={91} x2={138} y2={91} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Rect x={115} y={99} width={33} height={6} rx={2} fill={lime} />

          {/* Spine */}
          <Rect x={158} y={46} width={4} height={72} fill={amber} />

          {/* Right ledger page */}
          <Rect x={164} y={52} width={48} height={60} rx={3} fill={paper} />
          <Line x1={171} y1={63} x2={204} y2={63} stroke={ink} strokeWidth={2} strokeLinecap="round" />
          <Rect x={171} y={71} width={14} height={14} rx={2} fill={lime} />
          <Line x1={190} y1={74} x2={204} y2={74} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={190} y1={81} x2={200} y2={81} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={171} y1={94} x2={204} y2={94} stroke={lineMuted} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={171} y1={102} x2={195} y2={102} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />

          {/* Floating receipt slip peeking top-center */}
          <Path
            d="M140 24 H180 V48 H140 Z"
            fill={paper}
            stroke={colors.isDark ? colors.heroBorder : forest}
            strokeWidth={1.5}
          />
          <Line x1={147} y1={31} x2={173} y2={31} stroke={ink} strokeWidth={1.5} strokeLinecap="round" />
          <Line x1={147} y1={38} x2={165} y2={38} stroke={amber} strokeWidth={1.5} strokeLinecap="round" />
        </G>

        {/* Right sales column bars & terminal card */}
        <G>
          <Rect
            x={232}
            y={64}
            width={46}
            height={54}
            rx={4}
            fill={surface}
            stroke={lineMuted}
            strokeWidth={1.5}
          />
          <Rect x={240} y={92} width={8} height={18} rx={1.5} fill={lineMuted} />
          <Rect x={251} y={84} width={8} height={26} rx={1.5} fill={cream} />
          <Rect x={262} y={74} width={8} height={36} rx={1.5} fill={lime} />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
