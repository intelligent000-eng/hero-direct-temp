import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GTA_REGIONS } from "../data/gta";
import { GTA_SERVICES } from "../data/services";
import {
  LeadDto,
  SignedInContractor,
  claimLeadSlot,
  fetchLeads,
} from "../lib/api";
import { COLORS } from "../lib/theme";

interface ProInboxScreenProps {
  contractor: SignedInContractor | null;
  token: string | null;
  onGoToProAccount: () => void;
}

export function ProInboxScreen({
  contractor,
  token,
  onGoToProAccount,
}: ProInboxScreenProps) {
  const [regionFilter, setRegionFilter] = useState<string>("All GTA");
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [leads, setLeads] = useState<LeadDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const loadInbox = useCallback(
    async (isPullRefresh = false) => {
      if (isPullRefresh) {
        setRefreshing(true);
      }
      setErrorMsg("");
      try {
        const res = await fetchLeads({
          region: regionFilter,
          service: serviceFilter,
          token,
        });
        setLeads(res.leads ?? []);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to load live GTA lead inbox."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [regionFilter, serviceFilter, token]
  );

  useEffect(() => {
    let active = true;
    void fetchLeads({
      region: regionFilter,
      service: serviceFilter,
      token,
    })
      .then((res) => {
        if (!active) return;
        setErrorMsg("");
        setLeads(res.leads ?? []);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Unable to load live GTA lead inbox."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [regionFilter, serviceFilter, token]);

  async function handleClaim(leadId: string) {
    if (!contractor || !token) {
      onGoToProAccount();
      return;
    }
    setClaimingId(leadId);
    setErrorMsg("");
    try {
      const res = await claimLeadSlot(leadId, token);
      if (res.lead) {
        setLeads((prev) => prev.map((l) => (l.id === leadId ? res.lead : l)));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to claim lead slot."
      );
    } finally {
      setClaimingId(null);
    }
  }

  return (
    <View style={styles.container}>
      {/* Session Banner */}
      <Pressable onPress={onGoToProAccount} style={styles.sessionBar}>
        <View style={styles.sessionLeft}>
          <Ionicons
            name={contractor ? "checkmark-circle" : "key-outline"}
            size={18}
            color={contractor ? COLORS.emerald : COLORS.orange}
          />
          <View style={styles.flexOne}>
            <Text style={styles.sessionTitle}>
              {contractor
                ? contractor.businessName
                : "Sign in to Claim & Unlock Leads"}
            </Text>
            <Text style={styles.sessionSub}>
              {contractor
                ? `Verified Session · ${contractor.contractorId}`
                : "Tap here to enter your Pro Access Code or apply"}
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.inkMuted} />
      </Pressable>

      {/* Filters */}
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {GTA_REGIONS.map((reg) => {
            const active = regionFilter === reg;
            return (
              <Pressable
                key={reg}
                onPress={() => setRegionFilter(reg)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {reg}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setServiceFilter("all")}
            style={[
              styles.filterChip,
              serviceFilter === "all" && styles.filterChipDark,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                serviceFilter === "all" && styles.filterTextActive,
              ]}
            >
              All Trades
            </Text>
          </Pressable>
          {GTA_SERVICES.map((svc) => {
            const active = serviceFilter === svc.slug;
            return (
              <Pressable
                key={svc.slug}
                onPress={() => setServiceFilter(svc.slug)}
                style={[styles.filterChip, active && styles.filterChipDark]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {svc.shortName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          {errorMsg.toLowerCase().includes("credit") ? (
            <Pressable
              onPress={onGoToProAccount}
              style={{
                marginTop: 8,
                alignSelf: "flex-start",
                backgroundColor: COLORS.red,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: COLORS.white, fontSize: 11.5, fontWeight: "800" }}>
                Top Up Lead Credits →
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.emerald} />
          <Text style={styles.loadingText}>Loading live GTA leads...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadInbox(true)}
              tintColor={COLORS.emerald}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          {leads.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No leads match this filter</Text>
              <Text style={styles.emptySub}>
                Try selecting All GTA or All Trades, or pull down to refresh.
              </Text>
            </View>
          ) : (
            leads.map((lead) => {
              const isEmergency = lead.urgency
                .toLowerCase()
                .includes("emergency");
              const alreadyClaimedByMe = Boolean(
                contractor &&
                  lead.claimedPros.some(
                    (cp) => cp.id === contractor.contractorId
                  )
              );

              return (
                <View key={lead.id} style={styles.leadCard}>
                  <View style={styles.leadTopRow}>
                    <View
                      style={[
                        styles.servicePill,
                        isEmergency && styles.servicePillUrgent,
                      ]}
                    >
                      <Text
                        style={[
                          styles.servicePillText,
                          isEmergency && { color: COLORS.orange },
                        ]}
                      >
                        {lead.serviceName}
                      </Text>
                    </View>
                    <View style={styles.qualityPill}>
                      <Text style={styles.qualityText}>
                        Score {lead.qualityScore}/100
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.leadTask}>{lead.subTask}</Text>

                  <View style={styles.metaRow}>
                    <Text style={styles.metaText}>
                      {lead.cityName} · {lead.postalCode}
                    </Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.metaText}>{lead.createdAt}</Text>
                  </View>

                  <Text style={styles.leadNotes}>{lead.notes}</Text>

                  <View style={styles.specRow}>
                    <Text style={styles.specChip}>{lead.propertyType}</Text>
                    <Text style={styles.specChip}>{lead.urgency}</Text>
                    <Text style={styles.specChip}>{lead.budgetRange}</Text>
                  </View>

                  {/* 3-Pro Cap Progress */}
                  <View style={styles.capRow}>
                    <Text style={styles.capLabel}>
                      Slot Cap: {lead.claimedCount}/{lead.maxCap} pros claimed
                    </Text>
                    <Text
                      style={[
                        styles.capStatus,
                        lead.isLocked
                          ? { color: COLORS.red }
                          : { color: COLORS.emerald },
                      ]}
                    >
                      {lead.isLocked ? "LOCKED" : "OPEN"}
                    </Text>
                  </View>

                  {/* Unlocked Contact Box or Claim CTA */}
                  {lead.unlockedContact ? (
                    <View style={styles.unlockedBox}>
                      <Text style={styles.unlockedHeader}>
                        Contact Unlocked · {lead.homeownerName} (Prefers{" "}
                        {lead.contactMethod})
                      </Text>
                      <View style={styles.contactActions}>
                        {lead.unlockedContact.phone ? (
                          <>
                            <Pressable
                              onPress={() =>
                                void Linking.openURL(
                                  `tel:${lead.unlockedContact!.phone}`
                                )
                              }
                              style={styles.contactBtn}
                            >
                              <Ionicons
                                name="call"
                                size={14}
                                color={COLORS.white}
                              />
                              <Text style={styles.contactBtnText}>
                                {lead.unlockedContact.phone}
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() =>
                                void Linking.openURL(
                                  `sms:${lead.unlockedContact!.phone}`
                                )
                              }
                              style={styles.contactBtnDark}
                            >
                              <Ionicons
                                name="chatbubble"
                                size={14}
                                color={COLORS.white}
                              />
                              <Text style={styles.contactBtnText}>SMS</Text>
                            </Pressable>
                          </>
                        ) : null}

                        {lead.unlockedContact.email ? (
                          <Pressable
                            onPress={() =>
                              void Linking.openURL(
                                `mailto:${lead.unlockedContact!.email}`
                              )
                            }
                            style={styles.contactBtnOutline}
                          >
                            <Ionicons
                              name="mail"
                              size={14}
                              color={COLORS.inkPrimary}
                            />
                            <Text style={styles.contactBtnOutlineText}>
                              Email
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => void handleClaim(lead.id)}
                      disabled={
                        lead.isLocked ||
                        alreadyClaimedByMe ||
                        claimingId === lead.id
                      }
                      style={[
                        styles.claimBtn,
                        (lead.isLocked || alreadyClaimedByMe) &&
                          styles.claimBtnDisabled,
                      ]}
                    >
                      {claimingId === lead.id ? (
                        <ActivityIndicator size="small" color={COLORS.white} />
                      ) : (
                        <>
                          <Ionicons
                            name={
                              lead.isLocked
                                ? "lock-closed"
                                : "flash-outline"
                            }
                            size={15}
                            color={
                              lead.isLocked ? COLORS.inkMuted : COLORS.white
                            }
                          />
                          <Text
                            style={[
                              styles.claimBtnText,
                              lead.isLocked && { color: COLORS.inkMuted },
                            ]}
                          >
                            {lead.isLocked
                              ? "3/3 Cap Reached"
                              : alreadyClaimedByMe
                              ? "Already Claimed"
                              : contractor
                              ? `Claim Slot (${lead.claimedCount}/${lead.maxCap})`
                              : "Sign In to Claim Slot"}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  flexOne: {
    flex: 1,
  },
  sessionBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sessionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  sessionTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  sessionSub: {
    fontSize: 11.5,
    color: COLORS.inkSecondary,
  },
  filterWrap: {
    backgroundColor: COLORS.white,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 7,
  },
  filterChip: {
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterChipActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  filterChipDark: {
    backgroundColor: COLORS.slateDark,
    borderColor: COLORS.slateDark,
  },
  filterText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkSecondary,
  },
  filterTextActive: {
    color: COLORS.white,
  },
  errorBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 12,
    padding: 10,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.red,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkSecondary,
  },
  scroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  emptySub: {
    fontSize: 12.5,
    color: COLORS.inkSecondary,
    textAlign: "center",
  },
  leadCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 8,
  },
  leadTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  servicePill: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  servicePillUrgent: {
    backgroundColor: COLORS.orangeBg,
  },
  servicePillText: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.emeraldDark,
  },
  qualityPill: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  qualityText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.inkSecondary,
  },
  leadTask: {
    fontSize: 15.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkSecondary,
  },
  metaDot: {
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  leadNotes: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkSecondary,
  },
  specRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  specChip: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.inkSecondary,
    backgroundColor: COLORS.slateSoft,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  capRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSoft,
  },
  capLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  capStatus: {
    fontSize: 11,
    fontWeight: "800",
  },
  unlockedBox: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  unlockedHeader: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.emeraldDark,
  },
  contactActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.emerald,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  contactBtnDark: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.slateDark,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  contactBtnText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.white,
  },
  contactBtnOutline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  contactBtnOutlineText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  claimBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: COLORS.slateDark,
    borderRadius: 12,
    paddingVertical: 12,
  },
  claimBtnDisabled: {
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  claimBtnText: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.white,
  },
});
