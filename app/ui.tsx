import React from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  StyleProp,
  TextStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { Check, LucideIcon } from "lucide-react-native";

export const mint = "#67f2cc",
  ink = "#080c10",
  panel = "#12191f",
  muted = "#a3aeb8",
  line = "#273139",
  white = "#f7fbfa";
export const row: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 10,
};
export const box: ViewStyle = {
  borderRadius: 20,
  borderWidth: 1,
  borderColor: line,
  backgroundColor: panel,
  padding: 20,
  gap: 16,
};
export const field: TextStyle = {
  fontFamily: "Medium",
  fontSize: 16,
  color: white,
  backgroundColor: ink,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: line,
  paddingHorizontal: 14,
  paddingVertical: 13,
};
export const fill = StyleSheet.absoluteFill;
export const space: ViewStyle = { flex: 1 };
export function T({
  children,
  size = 15,
  color = white,
  bold = false,
  display = false,
  style,
  lines,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  bold?: boolean;
  display?: boolean;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          color,
          fontSize: size,
          fontFamily: display ? "Title" : bold ? "Bold" : "Medium",
          lineHeight: Math.ceil(size * (display ? 1.09 : 1.45)),
          letterSpacing: display ? -size * 0.05 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Tap({
  children,
  go,
  style,
  label,
  disabled = false,
}: {
  children: React.ReactNode;
  go: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={go}
      disabled={disabled}
      style={({ pressed }) => [
        style,
        disabled && { opacity: 0.48 },
        pressed && { opacity: 0.76, transform: [{ scale: 0.98 }] },
      ]}
    >
      {children}
    </Pressable>
  );
}
export function Btn({
  title,
  icon: Icon,
  go,
  primary = false,
  flat = false,
  style,
  disabled,
}: {
  title: string;
  icon?: LucideIcon;
  go: () => void;
  primary?: boolean;
  flat?: boolean;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Tap
      go={go}
      label={title}
      disabled={disabled}
      style={[
        row,
        {
          gap: 8,
          paddingHorizontal: flat ? 4 : 17,
          borderRadius: 13,
          justifyContent: "center",
          backgroundColor: primary ? mint : flat ? "transparent" : "#1d262e",
          minHeight: 46,
        },
        style,
      ]}
    >
      {Icon && (
        <Icon
          size={18}
          color={primary ? ink : flat ? muted : white}
          strokeWidth={2.1}
        />
      )}
      <T size={14} color={primary ? ink : flat ? muted : white} bold>
        {title}
      </T>
    </Tap>
  );
}
export function Brand() {
  return (
    <View style={[row, { gap: 9 }]}>
      <Svg width={33} height={33} viewBox="0 0 40 36">
        <Path
          d="M0 34L18 2H22L40 34H30L20 16L10 34ZM15 34L20 25L25 34Z"
          fill={mint}
        />
      </Svg>
      <T display size={25}>
        Atlantees
      </T>
    </View>
  );
}
export function Shade() {
  return (
    <LinearGradient
      style={fill}
      colors={["transparent", "#040c12eb"]}
      locations={[0.18, 1]}
    />
  );
}
export function Tick() {
  return (
    <View
      style={{
        width: 20,
        height: 20,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: mint,
        position: "absolute",
        right: 7,
        top: 7,
      }}
    >
      <Check size={13} color={ink} strokeWidth={3} />
    </View>
  );
}
