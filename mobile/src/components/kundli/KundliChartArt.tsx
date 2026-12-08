import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface Props {
  size: number;
  color: string;
}

export const KundliChartArt: React.FC<Props> = ({ size, color }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <Rect x="4" y="4" width="92" height="92" rx="4" stroke={color} strokeWidth="1.6" />
    <Path d="M4 4 L96 96 M96 4 L4 96" stroke={color} strokeWidth="1.2" />
    <Path d="M50 4 L96 50 L50 96 L4 50 Z" stroke={color} strokeWidth="1.6" />
    {[
      [50, 24],
      [24, 11],
      [76, 11],
      [89, 50],
      [11, 50],
      [50, 76],
      [76, 89],
      [24, 89],
    ].map(([cx, cy]) => (
      <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.6" fill={color} />
    ))}
  </Svg>
);
