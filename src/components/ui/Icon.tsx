/**
 * Icon — single source of truth for all icons in the app.
 * Uses @expo/vector-icons (Feather set) for consistent stroke style.
 * Never use emoji as structural icons — emoji rendering is platform-dependent
 * and cannot be themed via design tokens.
 */
import React from 'react';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Colors } from '../../theme';

export type IconName = ComponentProps<typeof Feather>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

export function Icon({ name, size = 20, color = Colors.textSecondary }: IconProps) {
  return <Feather name={name} size={size} color={color} />;
}
