import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GTA_CITIES, getCityBySlug } from "../data/gta";
import { GTA_SERVICES, getServiceBySlug } from "../data/services";
import { LeadDto, MatchedProPreview, submitLead } from "../lib/api";
import { formatPostal, lookupGtaPostal } from "../lib/postal";
import { SavedLeadReceipt } from "../lib/storage";
import { COLORS } from "../lib/theme";

const PROPERTY_TYPES = [
  "Detached",
  "Semi-Detached",
  "Townhouse",
  "Condo / Loft",
];

const URGENCY_OPTIONS = [
  { label: "Emergency Today", badge: "Priority < 30m", urgent: true },
  { label: "Within 48 Hours", badge: "Fast Track", urgent: false },
  { label: "This Week", badge: "Standard", urgent: false },
  { label: "Planning (1–3 Months)", badge: "Estimates", urgent: false },
];

const BUDGET_RANGES = [
  "Under $1,000 CAD",
  "$1,000 – $3,500 CAD",
  "$3,500 – $10,000 CAD",
  "$10,000 – $30,000 CAD",
  "$30,000+ CAD",
  "Not sure — need pro assessment",
];

const CONTACT_METHODS: ("SMS" | "Call" | "Email")[] = [
  "SMS",
  "Call",
  "Email",
];

export interface QuotePrefill {
  serviceSlug?: string;
  citySlug?: string;
  postalCode?: string;
  urgency?: string;
  nonce?: number;
}

interface QuoteFunnelScreenProps {
  prefill?: QuotePrefill | null;
  onLeadSubmitted: (receipt: SavedLeadReceipt) => void;
}

export function QuoteFunnelScreen({
  prefill,
  onLeadSubmitted,
}: QuoteFunnelScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [serviceSlug, setServiceSlug] = useState(
    prefill?.serviceSlug ?? "hvac"
  );
  const [subTask, setSubTask] = useState(
    () => getServiceBySlug(prefill?.serviceSlug ?? "hvac")?.subTasks[0] ?? ""
  );
  const [propertyType, setPropertyType] = useState("Detached");

  const [postalCode, setPostalCode] = useState(prefill?.postalCode ?? "");
  const [citySlug, setCitySlug] = useState(prefill?.citySlug ?? "toronto");
  const [urgency, setUrgency] = useState(prefill?.urgency ?? "This Week");

  const [budgetRange, setBudgetRange] = useState(
    "Not sure — need pro assessment"
  );
  const [notes, setNotes] = useState("");
  const [contactMethod, setContactMethod] = useState<"Call" | "SMS" | "Email">(
    "SMS"
  );

  const [homeownerName, setHomeownerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [caslConsent, setCaslConsent] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedLead, setSubmittedLead] = useState<LeadDto | null>(null);
  const [matchedPros, setMatchedPros] = useState<MatchedProPreview[]>([]);
  const [notificationsCount, setNotificationsCount] = useState(0);

  const selectedService = getServiceBySlug(serviceSlug) ?? GTA_SERVICES[0];
  const postalLookup = lookupGtaPostal(postalCode);
  const resolvedCity =
    postalLookup.city ?? getCityBySlug(citySlug) ?? GTA_CITIES[0];

  function handleSelectService(slug: string) {
    const svc = getServiceBySlug(slug);
    setServiceSlug(slug);
    if (svc) {
      setSubTask(svc.subTasks[0] ?? "");
    }
  }

  async function handleSubmit() {
    setErrorMsg("");
    if (!homeownerName.trim()) {
      setErrorMsg("Please enter your full name.");
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setErrorMsg("Enter a phone number or email address so pros can reply.");
      return;
    }
    if (!caslConsent) {
      setErrorMsg("Please approve CASL consent so up to 3 GTA pros can respond.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitLead({
        serviceSlug: selectedService.slug,
        subTask: subTask || selectedService.subTasks[0] || selectedService.name,
        citySlug: resolvedCity.slug,
        postalCode: postalLookup.formatted || resolvedCity.samplePostal,
        propertyType,
        urgency,
        budgetRange,
        notes:
          notes.trim() ||
          `${subTask} inquiry for a ${propertyType.toLowerCase()} home in ${resolvedCity.name}.`,
        homeownerName: homeownerName.trim(),
        homeownerPhone: phone.trim(),
        homeownerEmail: email.trim(),
        contactMethod,
        caslConsent,
      });

      setSubmittedLead(result.lead);
      setMatchedPros(result.notifiedPros ?? []);
      setNotificationsCount(result.notificationsCount ?? 0);

      onLeadSubmitted({
        id: result.lead.id,
        serviceName: result.lead.serviceName,
        subTask: result.lead.subTask,
        cityName: result.lead.cityName,
        postalCode: result.lead.postalCode,
        urgency: result.lead.urgency,
        createdAt: result.lead.createdAt,
        matchedProsCount: (result.notifiedPros ?? []).length,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Unable to submit quote request right now."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setSubmittedLead(null);
    setMatchedPros([]);
    setNotes("");
    setErrorMsg("");
    setStep(1);
  }

  if (submittedLead) {
    return (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.successCard}>
          <View style={styles.successBadge}>
            <Ionicons
              name="checkmark-circle"
              size={28}
              color={COLORS.emerald}
            />
          </View>
          <Text style={styles.successTitle}>
            Your GTA Quote Request is Live!
          </Text>
          <Text style={styles.successSub}>
            Request <Text style={styles.monoBold}>{submittedLead.id}</Text> was
            saved and routed to vetted {submittedLead.cityName} pros (strict max
            3-pro cap).
          </Text>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Trade</Text>
              <Text style={styles.summaryVal}>{submittedLead.serviceName}</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Location</Text>
              <Text style={styles.summaryVal}>
                {submittedLead.cityName} ({submittedLead.postalCode})
              </Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Quality Score</Text>
              <Text style={styles.summaryVal}>
                {submittedLead.qualityScore}/100
              </Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Alerts Dispatched</Text>
              <Text style={styles.summaryVal}>{notificationsCount} sent</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Matched GTA Pros Notified ({matchedPros.length})
        </Text>
        {matchedPros.map((pro) => (
          <View key={pro.id} style={styles.proMatchCard}>
            <View style={styles.proMatchTop}>
              <Text style={styles.proMatchName}>{pro.businessName}</Text>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color="#d97706" />
                <Text style={styles.ratingText}>
                  {pro.rating.toFixed(1)} ({pro.reviewCount})
                </Text>
              </View>
            </View>
            <Text style={styles.proMatchCred}>{pro.credentialBadge}</Text>
            <View style={styles.proMatchFooter}>
              <Text style={styles.proMatchCity}>{pro.city}</Text>
              <Text style={styles.proMatchEta}>{pro.etaText}</Text>
            </View>
          </View>
        ))}

        <Pressable onPress={handleReset} style={styles.secondaryBtn}>
          <Text style={styles.secondaryBtnText}>
            Submit Another Quote Request
          </Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Step Progress Header */}
      <View style={styles.progressHeader}>
        <View style={styles.progressTop}>
          <Text style={styles.progressTitle}>
            Step {step} of 4 ·{" "}
            {step === 1
              ? "Select Trade"
              : step === 2
              ? "GTA Location & Timing"
              : step === 3
              ? "Project Scope"
              : "Your Contact Info"}
          </Text>
          <Text style={styles.progressRight}>{step * 25}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${step * 25}%` }]} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 ? (
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>1. Choose Your GTA Trade</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChips}
            >
              {GTA_SERVICES.map((svc) => {
                const active = svc.slug === selectedService.slug;
                return (
                  <Pressable
                    key={svc.slug}
                    onPress={() => handleSelectService(svc.slug)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Ionicons
                      name={svc.iconName as keyof typeof Ionicons.glyphMap}
                      size={14}
                      color={active ? COLORS.white : COLORS.emerald}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {svc.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.serviceBanner}>
              {selectedService.name} · {selectedService.priceRangeCad}
            </Text>

            <Text style={styles.fieldLabel}>2. Specific Job / Issue</Text>
            <View style={styles.stackList}>
              {selectedService.subTasks.map((task) => {
                const active = subTask === task;
                return (
                  <Pressable
                    key={task}
                    onPress={() => setSubTask(task)}
                    style={[
                      styles.radioRow,
                      active && styles.radioRowActive,
                    ]}
                  >
                    <Ionicons
                      name={active ? "radio-button-on" : "radio-button-off"}
                      size={18}
                      color={active ? COLORS.emerald : COLORS.inkMuted}
                    />
                    <Text
                      style={[
                        styles.radioText,
                        active && styles.radioTextActive,
                      ]}
                    >
                      {task}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>3. Home Type</Text>
            <View style={styles.wrapChips}>
              {PROPERTY_TYPES.map((pt) => {
                const active = propertyType === pt;
                return (
                  <Pressable
                    key={pt}
                    onPress={() => setPropertyType(pt)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {pt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>GTA Postal Code</Text>
            <TextInput
              value={postalCode}
              onChangeText={(txt) => setPostalCode(formatPostal(txt))}
              placeholder="e.g. M5V 2T6 or L5B 1M2"
              placeholderTextColor={COLORS.inkMuted}
              autoCapitalize="characters"
              maxLength={7}
              style={styles.input}
            />
            <View
              style={[
                styles.helperBox,
                postalLookup.isGtaMatch && styles.helperBoxEmerald,
              ]}
            >
              <Text
                style={[
                  styles.helperText,
                  postalLookup.isGtaMatch && { color: COLORS.emeraldDark },
                ]}
              >
                {postalLookup.message}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>GTA Municipality</Text>
            <View style={styles.wrapChips}>
              {GTA_CITIES.map((c) => {
                const active = resolvedCity.slug === c.slug;
                return (
                  <Pressable
                    key={c.slug}
                    onPress={() => {
                      setCitySlug(c.slug);
                      if (!postalLookup.isGtaMatch) {
                        setPostalCode(c.samplePostal);
                      }
                    }}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {c.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>How Urgent Is This?</Text>
            <View style={styles.stackList}>
              {URGENCY_OPTIONS.map((opt) => {
                const active = urgency === opt.label;
                return (
                  <Pressable
                    key={opt.label}
                    onPress={() => setUrgency(opt.label)}
                    style={[
                      styles.radioRow,
                      active &&
                        (opt.urgent
                          ? styles.radioRowUrgent
                          : styles.radioRowActive),
                    ]}
                  >
                    <Ionicons
                      name={active ? "radio-button-on" : "radio-button-off"}
                      size={18}
                      color={
                        active
                          ? opt.urgent
                            ? COLORS.orange
                            : COLORS.emerald
                          : COLORS.inkMuted
                      }
                    />
                    <Text style={[styles.radioText, styles.flexOne]}>
                      {opt.label}
                    </Text>
                    <View
                      style={[
                        styles.urgencyBadge,
                        opt.urgent && styles.urgencyBadgeOrange,
                      ]}
                    >
                      <Text
                        style={[
                          styles.urgencyBadgeText,
                          opt.urgent && { color: COLORS.orange },
                        ]}
                      >
                        {opt.badge}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.card}>
            <Text style={styles.fieldLabel}>Estimated Budget (CAD)</Text>
            <View style={styles.stackList}>
              {BUDGET_RANGES.map((b) => {
                const active = budgetRange === b;
                return (
                  <Pressable
                    key={b}
                    onPress={() => setBudgetRange(b)}
                    style={[styles.radioRow, active && styles.radioRowActive]}
                  >
                    <Ionicons
                      name={active ? "radio-button-on" : "radio-button-off"}
                      size={18}
                      color={active ? COLORS.emerald : COLORS.inkMuted}
                    />
                    <Text style={styles.radioText}>{b}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Preferred Contact Method</Text>
            <View style={styles.wrapChips}>
              {CONTACT_METHODS.map((m) => {
                const active = contactMethod === m;
                return (
                  <Pressable
                    key={m}
                    onPress={() => setContactMethod(m)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {m}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Project Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Age of unit, floor/access notes, symptoms, or measurements..."
              placeholderTextColor={COLORS.inkMuted}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              style={[styles.input, styles.textArea]}
            />
          </View>
        ) : null}

        {step === 4 ? (
          <View style={styles.card}>
            <View style={styles.recapBox}>
              <Text style={styles.recapTitle}>Request Summary</Text>
              <Text style={styles.recapLine}>
                {selectedService.name} · {subTask}
              </Text>
              <Text style={styles.recapLine}>
                {resolvedCity.name} ({postalLookup.formatted || resolvedCity.samplePostal}) ·{" "}
                {urgency}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Full Name *</Text>
            <TextInput
              value={homeownerName}
              onChangeText={setHomeownerName}
              placeholder="Alex Patel"
              placeholderTextColor={COLORS.inkMuted}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Mobile Phone (Recommended for SMS Alerts)</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="(416) 555-0148"
              placeholderTextColor={COLORS.inkMuted}
              keyboardType="phone-pad"
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Email Address</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="alex@example.ca"
              placeholderTextColor={COLORS.inkMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />

            <View style={styles.consentRow}>
              <Switch
                value={caslConsent}
                onValueChange={setCaslConsent}
                trackColor={{ false: COLORS.border, true: COLORS.emeraldBorder }}
                thumbColor={caslConsent ? COLORS.emerald : COLORS.inkMuted}
              />
              <Text style={styles.consentText}>
                I agree under Canadian CASL rules that up to 3 vetted{" "}
                {resolvedCity.name} pros may contact me about this quote request.
              </Text>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Navigation Buttons */}
        <View style={styles.navRow}>
          {step > 1 ? (
            <Pressable
              onPress={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={16} color={COLORS.inkPrimary} />
              <Text style={styles.backBtnText}>Back</Text>
            </Pressable>
          ) : null}

          {step < 4 ? (
            <Pressable
              onPress={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
              style={[styles.nextBtn, styles.flexOne]}
            >
              <Text style={styles.nextBtnText}>Continue</Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => void handleSubmit()}
              disabled={isSubmitting}
              style={[
                styles.nextBtn,
                styles.flexOne,
                isSubmitting && { opacity: 0.7 },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Text style={styles.nextBtnText}>
                    Match With Verified GTA Pros
                  </Text>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={COLORS.white}
                  />
                </>
              )}
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  progressHeader: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  progressTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  progressRight: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.emerald,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.borderSoft,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: COLORS.emerald,
    borderRadius: 3,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  flexOne: {
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 2,
  },
  horizontalChips: {
    gap: 8,
    paddingVertical: 2,
  },
  wrapChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  serviceBanner: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.emeraldDark,
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stackList: {
    gap: 8,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  radioRowActive: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  radioRowUrgent: {
    backgroundColor: COLORS.orangeBg,
    borderColor: COLORS.orangeBorder,
  },
  radioText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkPrimary,
    flexShrink: 1,
  },
  radioTextActive: {
    fontWeight: "700",
    color: COLORS.emeraldDark,
  },
  urgencyBadge: {
    backgroundColor: COLORS.white,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  urgencyBadgeOrange: {
    borderColor: COLORS.orangeBorder,
  },
  urgencyBadgeText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.inkSecondary,
  },
  input: {
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.inkPrimary,
  },
  textArea: {
    minHeight: 96,
  },
  helperBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 10,
    padding: 10,
  },
  helperBoxEmerald: {
    backgroundColor: COLORS.emeraldBg,
  },
  helperText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.inkSecondary,
  },
  recapBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  recapTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: COLORS.emerald,
    textTransform: "uppercase",
  },
  recapLine: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  consentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 4,
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkSecondary,
  },
  errorBox: {
    backgroundColor: COLORS.redBg,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.red,
  },
  navRow: {
    flexDirection: "row",
    gap: 10,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.emerald,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  nextBtnText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.white,
  },
  successCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    padding: 18,
    alignItems: "center",
    gap: 10,
  },
  successBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.emeraldBg,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    textAlign: "center",
  },
  successSub: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.inkSecondary,
    textAlign: "center",
  },
  monoBold: {
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    width: "100%",
    marginTop: 6,
  },
  summaryPill: {
    width: "48.5%",
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 10,
  },
  summaryLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: COLORS.inkMuted,
    textTransform: "uppercase",
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 4,
  },
  proMatchCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 6,
  },
  proMatchTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  proMatchName: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fef3c7",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#92400e",
  },
  proMatchCred: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.emeraldDark,
  },
  proMatchFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  proMatchCity: {
    fontSize: 12,
    color: COLORS.inkSecondary,
  },
  proMatchEta: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.emerald,
  },
  secondaryBtn: {
    backgroundColor: COLORS.slateDark,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 4,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
});
