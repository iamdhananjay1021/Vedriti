import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

interface TabIconProps extends IconProps {
  active: boolean;
  detail?: string;
}

export const BackIcon: React.FC<IconProps> = ({ size = 22, color = '#2A170F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 5.5 4.5 12l6.5 6.5M5.5 12H20" stroke={color} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const ShareIcon: React.FC<IconProps> = ({ size = 20, color = '#2A170F' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M13.2 4.4 21.2 11.4 13.2 18.4V14.6C8.4 14.6 5.2 16.2 2.8 19.6 3.4 13.4 7.2 8.9 13.2 8.4Z"
      fill={color}
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </Svg>
);

const shape = (active: boolean, color: string) => ({
  fill: active ? color : 'none',
  stroke: color,
  strokeWidth: 1.9,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
});

export const HomeTabIcon: React.FC<TabIconProps> = ({ size = 24, color = '#8A7D70', active, detail = '#F2546A' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M3.5 10.6 12 3.4l8.5 7.2V19a1.8 1.8 0 0 1-1.8 1.8H5.3A1.8 1.8 0 0 1 3.5 19Z" {...shape(active, color)} />
    <Path d="M9.4 20.4v-4.2a2.6 2.6 0 0 1 5.2 0v4.2" fill={active ? detail : 'none'} stroke={active ? detail : color} strokeWidth={1.9} />
  </Svg>
);

export const PujaTabIcon: React.FC<TabIconProps> = ({ size = 24, color = '#8A7D70', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2.8c2.4 2.5 3.3 4.4 3.3 6a3.3 3.3 0 0 1-6.6 0c0-1.600.9-3.500 3.3-6Z" {...shape(active, color)} />
    <Path d="M2.800 14.200h18.400c-.8 4.100-4.500 6.800-9.200 6.800s-8.4-2.700-9.2-6.800Z" {...shape(active, color)} />
  </Svg>
);

export const StoreTabIcon: React.FC<TabIconProps> = ({ size = 24, color = '#8A7D70', active, detail = '#F2546A' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5.2 7.800h13.600l.9 11.200a1.800 1.800 0 0 1-1.800 2H6.100a1.800 1.800 0 0 1-1.800-2Z" {...shape(active, color)} />
    <Path d="M8.600 7.800V7a3.400 3.400 0 0 1 6.800 0v.8" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    <Path d="M9 11.600a3 3 0 0 0 6 0" fill="none" stroke={active ? detail : color} strokeWidth={1.9} strokeLinecap="round" />
  </Svg>
);

export const KundliTabIcon: React.FC<TabIconProps> = ({ size = 24, color = '#8A7D70', active, detail = '#F2546A' }) => {
  const line = active ? detail : color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="3" y="3" width="18" height="18" rx="3.5" {...shape(active, color)} />
      <Path d="M5 5l14 14M19 5 5 19" stroke={line} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M12 3.4 20.6 12 12 20.6 3.4 12Z" fill="none" stroke={line} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
};

export const ProfileTabIcon: React.FC<TabIconProps> = ({ size = 24, color = '#8A7D70', active }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="7.8" r="4.1" {...shape(active, color)} />
    <Path d="M4.200 20.800c0-4.100 3.500-6.600 7.800-6.600s7.800 2.500 7.800 6.600Z" {...shape(active, color)} />
  </Svg>
);
