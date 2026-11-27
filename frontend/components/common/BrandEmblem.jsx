import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import Colors from '../../constants/Colors';

export default function BrandEmblem({ size = 64, color = Colors.mutedGold }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <Circle cx="40" cy="40" r="37" stroke={color} strokeWidth="1.5" />
        <Circle cx="40" cy="40" r="31" stroke={color} strokeWidth="0.75" strokeDasharray="3 3" />
        <Polygon
          points="40,12 64,40 40,68 16,40"
          stroke={color}
          strokeWidth="1.25"
          fill="none"
        />
        <Rect
          x="32"
          y="32"
          width="16"
          height="16"
          transform="rotate(45 40 40)"
          stroke={color}
          strokeWidth="1"
          fill="rgba(197, 164, 109, 0.14)"
        />
        <Path
          d="M35 34H46M35 40H44M35 46H46M35 34V46"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}
