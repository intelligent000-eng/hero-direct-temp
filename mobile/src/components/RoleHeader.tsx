import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../lib/theme";

export type AppRole = "homeowner" | "pro";

interface RoleHeaderProps {
  role: AppRole;
  onChangeRole: (role: AppRole) => void;
  proSignedInName?: string | null;
}

export function RoleHeader({
  role,
  onChangeRole,
  proSignedInName,
}: RoleHeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.brandRow}>
        <View style={styles.logoBadge}>
          <Ionicons name="shield-checkmark" size={18} color={COLORS.white} />
        </View>
        <View>
          <Text style={styles.brandTitle}>Hero.direct</Text>
          <Text style={styles.brandSub}>GTA Verified Trades</Text>
        </View>
      </View>

      <View style={styles.switcher}>
        <Pressable
          onPress={() => onChangeRole("homeowner")}
          style={[
            styles.switchBtn,
            role === "homeowner" && styles.switchBtnActive,
          ]}
        >
          <Ionicons
            name="home-outline"
            size={14}
            color={role === "homeowner" ? COLORS.white : COLORS.inkSecondary}
          />
          <Text
            style={[
              styles.switchText,
              role === "homeowner" && styles.switchTextActive,
            ]}
          >
            Homeowner
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChangeRole("pro")}
          style={[
            styles.switchBtn,
            role === "pro" && styles.switchBtnProActive,
          ]}
        >
          <Ionicons
            name="briefcase-outline"
            size={14}
            color={role === "pro" ? COLORS.white : COLORS.inkSecondary}
          />
          <Text
            style={[
              styles.switchText,
              role === "pro" && styles.switchTextActive,
            ]}
          >
            Pro Portal
          </Text>
          {proSignedInName ? <View style={styles.onlineDot} /> : null}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.emerald,
  },
  switcher: {
    flexDirection: "row",
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 2,
  },
  switchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  switchBtnActive: {
    backgroundColor: COLORS.emerald,
  },
  switchBtnProActive: {
    backgroundColor: COLORS.slateDark,
  },
  switchText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkSecondary,
  },
  switchTextActive: {
    color: COLORS.white,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34d399",
  },
});
