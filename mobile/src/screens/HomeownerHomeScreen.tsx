import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GTA_CITIES } from "../data/gta";
import { GTA_SERVICES } from "../data/services";
import { formatPostal, lookupGtaPostal } from "../lib/postal";
import { SavedLeadReceipt } from "../lib/storage";
import { COLORS } from "../lib/theme";

interface HomeownerHomeScreenProps {
  recentReceipts: SavedLeadReceipt[];
  onStartQuote: (opts?: {
    serviceSlug?: string;
    citySlug?: string;
    postalCode?: string;
    urgency?: string;
  }) => void;
  onOpenExplore: (tab?: "services" | "cities") => void;
}

const FEATURED_SLUGS = [
  "hvac",
  "plumbing",
  "electrical",
  "roofing",
  "waterproofing",
  "renovation",
];

export function HomeownerHomeScreen({
  recentReceipts,
  onStartQuote,
  onOpenExplore,
}: HomeownerHomeScreenProps) {
  const [postalInput, setPostalInput] = useState("");
  const postalResult = lookupGtaPostal(postalInput);
  const featuredServices = GTA_SERVICES.filter((s) =>
    FEATURED_SLUGS.includes(s.slug)
  );

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.pillRow}>
          <View style={styles.emeraldPill}>
            <Ionicons
              name="checkmark-circle"
              size={13}
              color={COLORS.emerald}
            />
            <Text style={styles.emeraldPillText}>
              Greater Toronto Area · 14 Trades
            </Text>
          </View>
        </View>

        <Text style={styles.heroTitle}>
          Direct quotes from verified GTA pros — max 3 matches, zero spam.
        </Text>
        <Text style={styles.heroSubtitle}>
          Licensed Ontario trades (TSSA, ECRA/ESA, 306A, WSIB) serving Toronto,
          Peel, York, Halton & Durham West.
        </Text>

        <View style={styles.heroCtaRow}>
          <Pressable
            onPress={() => onStartQuote()}
            style={styles.primaryCta}
          >
            <Text style={styles.primaryCtaText}>Get Free GTA Quotes</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>3 Pros</Text>
            <Text style={styles.statLabel}>Strict Cap</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>~15 min</Text>
            <Text style={styles.statLabel}>Avg Callback</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>Free</Text>
            <Text style={styles.statLabel}>For Homeowners</Text>
          </View>
        </View>
      </View>

      {/* Emergency Dispatch Card */}
      <Pressable
        onPress={() =>
          onStartQuote({ urgency: "Emergency Today", serviceSlug: "plumbing" })
        }
        style={styles.emergencyCard}
      >
        <View style={styles.emergencyIcon}>
          <Ionicons name="flash" size={20} color={COLORS.orange} />
        </View>
        <View style={styles.flexOne}>
          <Text style={styles.emergencyTitle}>
            No Heat, Burst Pipe or Power Issue?
          </Text>
          <Text style={styles.emergencySub}>
            Tap for 24/7 Emergency GTA Dispatch (&lt; 30 min response)
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.orange} />
      </Pressable>

      {/* Postal Code Instant GTA Zone Check */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="location" size={18} color={COLORS.emerald} />
          <Text style={styles.cardTitle}>Check Pro Availability by Postal Code</Text>
        </View>
        <Text style={styles.cardDesc}>
          Enter any GTA postal code (e.g. M5V 2T6, L5B 1M2, L3R 9W3) to verify
          active pros in your neighbourhood.
        </Text>

        <View style={styles.postalRow}>
          <TextInput
            value={postalInput}
            onChangeText={(txt) => setPostalInput(formatPostal(txt))}
            placeholder="M5V 2T6"
            placeholderTextColor={COLORS.inkMuted}
            autoCapitalize="characters"
            maxLength={7}
            style={styles.postalInput}
          />
          <Pressable
            onPress={() =>
              onStartQuote({
                postalCode: postalResult.formatted || "M5V 2T6",
                citySlug: postalResult.city?.slug || "toronto",
              })
            }
            style={styles.postalBtn}
          >
            <Text style={styles.postalBtnText}>Start Quote</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.postalStatusBox,
            postalResult.isGtaMatch
              ? styles.postalStatusMatch
              : styles.postalStatusNeutral,
          ]}
        >
          <Text
            style={[
              styles.postalStatusText,
              postalResult.isGtaMatch && { color: COLORS.emeraldDark },
            ]}
          >
            {postalResult.message}
          </Text>
        </View>
      </View>

      {/* Popular GTA Trades Grid */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Popular GTA Trades</Text>
        <Pressable onPress={() => onOpenExplore("services")}>
          <Text style={styles.linkText}>All {GTA_SERVICES.length} Trades →</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        {featuredServices.map((svc) => (
          <Pressable
            key={svc.slug}
            onPress={() => onStartQuote({ serviceSlug: svc.slug })}
            style={styles.tradeTile}
          >
            <View style={styles.tradeIconWrap}>
              <Ionicons
                name={svc.iconName as keyof typeof Ionicons.glyphMap}
                size={20}
                color={COLORS.emerald}
              />
            </View>
            <Text style={styles.tradeTitle} numberOfLines={1}>
              {svc.shortName}
            </Text>
            <Text style={styles.tradeMeta} numberOfLines={1}>
              {svc.priceRangeCad}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Recent Submitted Requests on This Device */}
      {recentReceipts.length > 0 ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="receipt-outline" size={18} color={COLORS.emerald} />
            <Text style={styles.cardTitle}>Your Recent Quote Requests</Text>
          </View>
          <View style={styles.receiptList}>
            {recentReceipts.map((item) => (
              <View key={item.id} style={styles.receiptRow}>
                <View style={styles.flexOne}>
                  <Text style={styles.receiptTrade}>
                    {item.serviceName} · {item.cityName}
                  </Text>
                  <Text style={styles.receiptSub} numberOfLines={1}>
                    {item.subTask} ({item.postalCode})
                  </Text>
                  <Text style={styles.receiptId}>
                    Ref: {item.id} · {item.urgency}
                  </Text>
                </View>
                <View style={styles.receiptBadge}>
                  <Text style={styles.receiptBadgeText}>
                    {item.matchedProsCount} matched
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* GTA Coverage Snapshot */}
      <View style={styles.card}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.cardTitle}>Live GTA Coverage ({GTA_CITIES.length} Cities)</Text>
          <Pressable onPress={() => onOpenExplore("cities")}>
            <Text style={styles.linkText}>Explore Cities →</Text>
          </Pressable>
        </View>
        <View style={styles.cityChips}>
          {GTA_CITIES.map((city) => (
            <Pressable
              key={city.slug}
              onPress={() =>
                onStartQuote({
                  citySlug: city.slug,
                  postalCode: city.samplePostal,
                })
              }
              style={styles.cityChip}
            >
              <Text style={styles.cityChipName}>{city.name}</Text>
              <Text style={styles.cityChipPros}>
                {city.activeProsCount} pros
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  flexOne: {
    flex: 1,
  },
  heroCard: {
    backgroundColor: COLORS.slateDark,
    borderRadius: 20,
    padding: 18,
    gap: 10,
  },
  pillRow: {
    flexDirection: "row",
  },
  emeraldPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(5, 150, 105, 0.18)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.35)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  emeraldPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#6ee7b7",
  },
  heroTitle: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: "800",
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: "#cbd5e1",
  },
  heroCtaRow: {
    marginTop: 4,
  },
  primaryCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.emerald,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  primaryCtaText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(148, 163, 184, 0.22)",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: "rgba(148, 163, 184, 0.22)",
  },
  emergencyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.orangeBg,
    borderWidth: 1,
    borderColor: COLORS.orangeBorder,
    borderRadius: 16,
    padding: 14,
  },
  emergencyIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  emergencyTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#9a3412",
  },
  emergencySub: {
    fontSize: 12,
    color: "#c2410c",
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  cardDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkSecondary,
  },
  postalRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 2,
  },
  postalInput: {
    flex: 1,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.inkPrimary,
    letterSpacing: 0.6,
  },
  postalBtn: {
    backgroundColor: COLORS.slateDark,
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  postalBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.white,
  },
  postalStatusBox: {
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  postalStatusMatch: {
    backgroundColor: COLORS.emeraldBg,
  },
  postalStatusNeutral: {
    backgroundColor: COLORS.slateSoft,
  },
  postalStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkSecondary,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.emerald,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tradeTile: {
    width: "48.4%",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 13,
    gap: 6,
  },
  tradeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.emeraldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  tradeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  tradeMeta: {
    fontSize: 11.5,
    color: COLORS.inkMuted,
    fontWeight: "600",
  },
  receiptList: {
    gap: 8,
  },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  receiptTrade: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  receiptSub: {
    fontSize: 12,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  receiptId: {
    fontSize: 11,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  receiptBadge: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  receiptBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.emeraldDark,
  },
  cityChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  cityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  cityChipName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  cityChipPros: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.emerald,
  },
});
