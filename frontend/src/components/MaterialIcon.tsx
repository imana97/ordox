import React from 'react';
import glyphMap from 'react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';

interface MaterialIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}

/**
 * MaterialCommunityIcons component for web using the MaterialDesignIcons font
 * that's already loaded in App.tsx
 */
export const MaterialIcon: React.FC<MaterialIconProps> = ({ 
  name, 
  size = 20, 
  color = 'currentColor',
  style 
}) => {
  const glyph = (glyphMap as Record<string, number>)[name];
  
  if (!glyph) {
    return null;
  }

  return (
    <span
      style={{
        fontFamily: 'MaterialDesignIcons',
        fontSize: size,
        color: color,
        lineHeight: 1,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      {String.fromCodePoint(glyph)}
    </span>
  );
};

