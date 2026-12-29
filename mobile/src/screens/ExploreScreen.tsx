import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GTA_CITIES, GtaCity } from "../data/gta";
import { GTA_SERVICES, GtaService } from "../data/services";
import { COLORS } from "../lib/theme";

interface ExploreScreenProps {
  initialTab?: "services" | "cities";
  onStartQuote: (opts: {
    serviceSlug?: string;
    citySlug?: string;
    postalCode?: string;
  }) => void;
}

export function ExploreScreen({
  initialTab = "services",
  onStartQuote,
}: ExploreScreenProps) {
  const [subTab, setSubTab] = useState<"services" | "cities">(initialTab);
  const [query, setQuery] = useState("");
  const [selectedService, setSelectedService] = useState<GtaService | null>(
    null
  );
  const [selectedCity, setSelectedCity] = useState<GtaCity | null>(null);

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GTA_SERVICES;
    return GTA_SERVICES.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.subTasks.some((t) => t.toLowerCase().includes(q))
    );
  }, [query]);

  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GTA_CITIES;
    return GTA_CITIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.tagline.toLowerCase().includes(q) ||
        c.neighbourhoods.some((n) => n.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <View style={styles.container}>
      {/* Sub-tab switch + search */}
      <View style={styles.topControls}>
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => setSubTab("services")}
            style={[
              styles.segmentBtn,
              subTab === "services" && styles.segmentBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                subTab === "services" && styles.segmentTextActive,
              ]}
            >
              GTA Trades ({GTA_SERVICES.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSubTab("cities")}
            style={[
              styles.segmentBtn,
              subTab === "cities" && styles.segmentBtnActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                subTab === "cities" && styles.segmentTextActive,
              ]}
            >
              GTA Cities ({GTA_CITIES.length})
            </Text>
          </Pressable>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={16} color={COLORS.inkMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={
              subTab === "services"
                ? "Search trades (furnace, roof, drain...)"
                : "Search GTA city or neighbourhood..."
            }
            placeholderTextColor={COLORS.inkMuted}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={16} color={COLORS.inkMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      >
        {subTab === "services"
          ? filteredServices.map((svc) => (
              <Pressable
                key={svc.slug}
                onPress={() => setSelectedService(svc)}
                style={styles.itemCard}
              >
                <View style={styles.itemRow}>
                  <View style={styles.iconCircle}>
                    <Ionicons
                      name={svc.iconName as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={COLORS.emerald}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.categoryLabel}>{svc.category}</Text>
                    <Text style={styles.itemTitle}>{svc.name}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.inkMuted}
                  />
                </View>
                <Text style={styles.itemTagline}>{svc.tagline}</Text>
                <View style={styles.metaStrip}>
                  <View style={styles.metaBadge}>
                    <Text style={styles.metaBadgeText}>{svc.priceRangeCad}</Text>
                  </View>
                  <View style={styles.metaBadge}>
                    <Text style={styles.metaBadgeText}>{svc.responseSla}</Text>
                  </View>
                </View>
              </Pressable>
            ))
          : filteredCities.map((city) => (
              <Pressable
                key={city.slug}
                onPress={() => setSelectedCity(city)}
                style={styles.itemCard}
              >
                <View style={styles.itemRow}>
                  <View style={styles.iconCircle}>
                    <Ionicons
                      name="location"
                      size={20}
                      color={COLORS.emerald}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.categoryLabel}>{city.region}</Text>
                    <Text style={styles.itemTitle}>{city.name}</Text>
                  </View>
                  <View style={styles.prosCountBadge}>
                    <Text style={styles.prosCountText}>
                      {city.activeProsCount} pros
                    </Text>
                  </View>
                </View>
                <Text style={styles.itemTagline}>{city.tagline}</Text>
                <View style={styles.metaStrip}>
                  <View style={styles.metaBadge}>
                    <Text style={styles.metaBadgeText}>
                      FSA {city.postalDisplay}
                    </Text>
                  </View>
                  <View style={styles.metaBadge}>
                    <Text style={styles.metaBadgeText}>
                      ~{city.avgResponseMinutes} min avg callback
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
      </ScrollView>

      {/* Trade Detail Modal */}
      <Modal
        visible={Boolean(selectedService)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedService(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedService ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View style={styles.flexOne}>
                    <Text style={styles.categoryLabel}>
                      {selectedService.category}
                    </Text>
                    <Text style={styles.modalTitle}>
                      {selectedService.name}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedService(null)}
                    style={styles.closeBtn}
                  >
                    <Ionicons name="close" size={20} color={COLORS.inkPrimary} />
                  </Pressable>
                </View>

                <Text style={styles.modalDesc}>{selectedService.tagline}</Text>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Typical Range: </Text>
                    {selectedService.priceRangeCad}
                  </Text>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Dispatch SLA: </Text>
                    {selectedService.responseSla}
                  </Text>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Licensing: </Text>
                    {selectedService.licenseRequired}
                  </Text>
                </View>

                <Text style={styles.subHeading}>Common GTA Projects</Text>
                {selectedService.subTasks.map((t) => (
                  <View key={t} style={styles.bulletRow}>
                    <Ionicons
                      name="checkmark-circle"
                      size={16}
                      color={COLORS.emerald}
                    />
                    <Text style={styles.bulletText}>{t}</Text>
                  </View>
                ))}

                <Text style={styles.subHeading}>Vetting Checklist</Text>
                {selectedService.checklist.map((c) => (
                  <View key={c} style={styles.bulletRow}>
                    <Ionicons
                      name="shield-checkmark"
                      size={15}
                      color={COLORS.slateDark}
                    />
                    <Text style={styles.bulletText}>{c}</Text>
                  </View>
                ))}

                <Pressable
                  onPress={() => {
                    const slug = selectedService.slug;
                    setSelectedService(null);
                    onStartQuote({ serviceSlug: slug });
                  }}
                  style={styles.modalCta}
                >
                  <Text style={styles.modalCtaText}>
                    Get Free {selectedService.shortName} Quotes
                  </Text>
                </Pressable>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* City Detail Modal */}
      <Modal
        visible={Boolean(selectedCity)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedCity(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            {selectedCity ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View style={styles.flexOne}>
                    <Text style={styles.categoryLabel}>
                      {selectedCity.region}
                    </Text>
                    <Text style={styles.modalTitle}>{selectedCity.name}</Text>
                  </View>
                  <Pressable
                    onPress={() => setSelectedCity(null)}
                    style={styles.closeBtn}
                  >
                    <Ionicons name="close" size={20} color={COLORS.inkPrimary} />
                  </Pressable>
                </View>

                <Text style={styles.modalDesc}>{selectedCity.tagline}</Text>

                <View style={styles.infoBox}>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Active Verified Pros: </Text>
                    {selectedCity.activeProsCount}
                  </Text>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Postal Zones: </Text>
                    {selectedCity.postalDisplay} (e.g. {selectedCity.samplePostal})
                  </Text>
                  <Text style={styles.infoLine}>
                    <Text style={styles.infoBold}>Avg Response: </Text>~
                    {selectedCity.avgResponseMinutes} mins
                  </Text>
                </View>

                <Text style={styles.subHeading}>Key Neighbourhoods</Text>
                {selectedCity.neighbourhoods.map((n) => (
                  <View key={n} style={styles.bulletRow}>
                    <Ionicons
                      name="location-outline"
                      size={16}
                      color={COLORS.emerald}
                    />
                    <Text style={styles.bulletText}>{n}</Text>
                  </View>
                ))}

                <Pressable
                  onPress={() => {
                    const c = selectedCity;
                    setSelectedCity(null);
                    onStartQuote({
                      citySlug: c.slug,
                      postalCode: c.samplePostal,
                    });
                  }}
                  style={styles.modalCta}
                >
                  <Text style={styles.modalCtaText}>
                    Request Quote in {selectedCity.name}
                  </Text>
                </Pressable>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  topControls: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  segmentWrap: {
    flexDirection: "row",
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.slateDark,
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkSecondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.inkPrimary,
    fontWeight: "500",
  },
  scroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  flexOne: {
    flex: 1,
  },
  itemCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 8,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.emeraldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.emerald,
    textTransform: "uppercase",
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  itemTagline: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkSecondary,
  },
  metaStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaBadge: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSoft,
  },
  metaBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.inkSecondary,
  },
  prosCountBadge: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  prosCountText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: COLORS.emeraldDark,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "86%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.slateSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  modalDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.inkSecondary,
    marginTop: 8,
  },
  infoBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 14,
    padding: 12,
    gap: 5,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoLine: {
    fontSize: 12.5,
    color: COLORS.inkSecondary,
  },
  infoBold: {
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  subHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 14,
    marginBottom: 8,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.inkSecondary,
  },
  modalCta: {
    backgroundColor: COLORS.emerald,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
    marginBottom: 12,
  },
  modalCtaText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.white,
  },
});
