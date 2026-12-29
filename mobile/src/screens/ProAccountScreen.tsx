import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { GTA_SERVICES } from "../data/services";
import {
  ContractorApplicationDto,
  CreditPack,
  PaymentMethodId,
  PaymentOrderDto,
  PickedDocAsset,
  SignedInContractor,
  fetchBilling,
  fetchProsAndApplications,
  sendProVerificationCode,
  signInContractor,
  signOutContractor,
  startCheckout,
  submitPaymentProof,
  submitProApplication,
  verifyProEmailCode,
} from "../lib/api";
import { COLORS } from "../lib/theme";

const APPLY_REGIONS = [
  "Toronto",
  "Peel Region",
  "York Region",
  "Halton Region",
  "Durham Region",
];

interface ProAccountScreenProps {
  contractor: SignedInContractor | null;
  token: string | null;
  onSignedIn: (contractor: SignedInContractor, token: string) => Promise<void>;
  onSignedOut: () => Promise<void>;
}

export function ProAccountScreen({
  contractor,
  token,
  onSignedIn,
  onSignedOut,
}: ProAccountScreenProps) {
  const [loginMethod, setLoginMethod] = useState<"password" | "accessCode">(
    "password"
  );
  const [identifier, setIdentifier] = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");
  const [accessCode, setAccessCode] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Contractor onboarding application form
  const [bizName, setBizName] = useState("");
  const [tradeSlug, setTradeSlug] = useState("hvac");
  const [primaryRegion, setPrimaryRegion] = useState("Toronto");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [sendingEmailCode, setSendingEmailCode] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [verifyingEmailCode, setVerifyingEmailCode] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupPasswordConfirm, setSignupPasswordConfirm] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [fsaPrefixes, setFsaPrefixes] = useState("");
  const [proofOfAddressDoc, setProofOfAddressDoc] =
    useState<PickedDocAsset | null>(null);
  const [articlesDoc, setArticlesDoc] = useState<PickedDocAsset | null>(null);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState("");
  const [applySuccess, setApplySuccess] =
    useState<ContractorApplicationDto | null>(null);
  const [applications, setApplications] = useState<ContractorApplicationDto[]>(
    []
  );

  // Billing & 4-Method Credits State
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [leadCredits, setLeadCredits] = useState(0);
  const [orders, setOrders] = useState<PaymentOrderDto[]>([]);
  const [selectedPackId, setSelectedPackId] = useState("pack_starter");
  const [selectedMethod, setSelectedMethod] =
    useState<PaymentMethodId>("credit_card");
  const [checkingOut, setCheckingOut] = useState(false);
  const [billingError, setBillingError] = useState("");
  const [billingNotice, setBillingNotice] = useState("");
  const [activeTransfer, setActiveTransfer] = useState<{
    orderId: string;
    referenceCode: string;
    depositEmail: string;
    amountCadDisplay: string;
    steps: string[];
  } | null>(null);
  const [proofRef, setProofRef] = useState("");
  const [savingProof, setSavingProof] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchProsAndApplications()
      .then((res) => {
        if (active) {
          setApplications(res.applications ?? []);
        }
      })
      .catch(() => {
        // Non-blocking directory refresh.
      });
    void fetchBilling(token)
      .then((res) => {
        if (!active) return;
        setPacks(res.packs ?? []);
        setLeadCredits(res.billing?.leadCredits ?? 0);
        setOrders(res.billing?.orders ?? []);
      })
      .catch(() => {
        // Non-blocking billing refresh.
      });
    return () => {
      active = false;
    };
  }, [token]);

  async function refreshBillingNow() {
    try {
      const res = await fetchBilling(token);
      setPacks(res.packs ?? []);
      setLeadCredits(res.billing?.leadCredits ?? 0);
      setOrders(res.billing?.orders ?? []);
    } catch {
      // Ignore transient refresh failure.
    }
  }

  async function handleMobileCheckout() {
    if (!token || !contractor) {
      setBillingError("Sign in as a verified contractor above first.");
      return;
    }
    setBillingError("");
    setBillingNotice("");
    setCheckingOut(true);
    try {
      const res = await startCheckout({
        token,
        packId: selectedPackId,
        paymentMethod: selectedMethod,
      });
      if (res.checkoutUrl) {
        await Linking.openURL(res.checkoutUrl);
        return;
      }
      if (res.instructions) {
        setActiveTransfer({
          orderId: res.order.id,
          referenceCode: res.instructions.referenceCode,
          depositEmail: res.instructions.depositEmail,
          amountCadDisplay: res.instructions.amountCadDisplay,
          steps: res.instructions.steps,
        });
        setBillingNotice(
          `Order ${res.instructions.referenceCode} created. Complete your transfer below.`
        );
        await refreshBillingNow();
      }
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : "Unable to start checkout."
      );
    } finally {
      setCheckingOut(false);
    }
  }

  async function handleMobileProof() {
    if (!token || !activeTransfer || !proofRef.trim()) return;
    setSavingProof(true);
    setBillingError("");
    try {
      await submitPaymentProof({
        token,
        orderId: activeTransfer.orderId,
        payerReference: proofRef.trim(),
      });
      setBillingNotice(
        `Confirmation # saved for ${activeTransfer.referenceCode}. Admin verification email sent!`
      );
      setProofRef("");
      await refreshBillingNow();
    } catch (err) {
      setBillingError(
        err instanceof Error ? err.message : "Failed to save confirmation #."
      );
    } finally {
      setSavingProof(false);
    }
  }

  async function handleLogin() {
    setLoginError("");
    const secret =
      loginMethod === "password" ? passwordLogin : accessCode.trim();
    if (!identifier.trim() || !secret) {
      setLoginError(
        loginMethod === "password"
          ? "Enter your dispatch email and password."
          : "Enter your dispatch email and Access Code."
      );
      return;
    }
    setLoggingIn(true);
    try {
      const res = await signInContractor(
        identifier.trim(),
        loginMethod === "password"
          ? { password: passwordLogin }
          : { accessCode: accessCode.trim() }
      );
      await onSignedIn(res.contractor, res.token);
      setPasswordLogin("");
      setAccessCode("");
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : "Invalid contractor credentials."
      );
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleSendMobileEmailCode() {
    setApplyError("");
    setEmailNotice("");
    const cleanEmail = contactEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setApplyError("Enter your dispatch email first.");
      return;
    }
    setSendingEmailCode(true);
    try {
      await sendProVerificationCode(cleanEmail, bizName.trim());
      setEmailCodeSent(true);
      setEmailVerificationToken("");
      setEmailNotice(`6-digit code sent from info@hero-direct.ca to ${cleanEmail}`);
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : "Failed to send verification code."
      );
    } finally {
      setSendingEmailCode(false);
    }
  }

  async function handleVerifyMobileEmailCode() {
    setApplyError("");
    setEmailNotice("");
    const cleanEmail = contactEmail.trim().toLowerCase();
    if (!/^\d{6}$/.test(emailOtpCode.trim())) {
      setApplyError("Enter the 6-digit numeric code sent to your email.");
      return;
    }
    setVerifyingEmailCode(true);
    try {
      const res = await verifyProEmailCode(cleanEmail, emailOtpCode.trim());
      setEmailVerificationToken(res.verificationToken);
      setEmailNotice(`Email ${cleanEmail} verified!`);
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : "Invalid verification code."
      );
    } finally {
      setVerifyingEmailCode(false);
    }
  }

  async function handleLogout() {
    await signOutContractor(token);
    await onSignedOut();
  }

  async function pickVerificationDoc(which: "address" | "articles") {
    setApplyError("");
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.length) return;
    const asset = result.assets[0];
    if (typeof asset.size === "number" && asset.size > 2 * 1024 * 1024) {
      setApplyError("Each verification document must be 2 MB or smaller.");
      return;
    }
    const picked: PickedDocAsset = {
      uri: asset.uri,
      name: asset.name || `${which}.pdf`,
      mimeType: asset.mimeType || "application/pdf",
      size: asset.size,
      file: (asset as unknown as { file?: File }).file,
    };
    if (which === "address") {
      setProofOfAddressDoc(picked);
    } else {
      setArticlesDoc(picked);
    }
  }

  async function handleApply() {
    setApplyError("");
    setApplySuccess(null);
    if (!bizName.trim()) {
      setApplyError("Registered business name is required.");
      return;
    }
    if (!contactEmail.trim()) {
      setApplyError("Dispatch email is required.");
      return;
    }
    if (!emailVerificationToken) {
      setApplyError("Verify your email with the 6-digit code first.");
      return;
    }
    if (signupPassword.length < 8) {
      setApplyError("Create a password of at least 8 characters.");
      return;
    }
    if (signupPassword !== signupPasswordConfirm) {
      setApplyError("Passwords do not match.");
      return;
    }
    if (!proofOfAddressDoc || !articlesDoc) {
      setApplyError(
        "Upload both Proof of Address (Bank Statement / Driver's Licence) and Articles of Incorporation."
      );
      return;
    }

    setApplying(true);
    try {
      const res = await submitProApplication({
        businessName: bizName.trim(),
        tradeSlug,
        primaryRegion,
        licenseNumber: licenseNumber.trim(),
        contactEmail: contactEmail.trim().toLowerCase(),
        contactPhone: contactPhone.trim(),
        fsaPrefixes: fsaPrefixes.trim(),
        password: signupPassword,
        emailVerificationToken,
        proofOfAddress: proofOfAddressDoc,
        articlesOfIncorporation: articlesDoc,
      });
      setApplySuccess(res.application);
      setApplications((prev) => [res.application, ...prev]);
      setBizName("");
      setLicenseNumber("");
      setContactEmail("");
      setEmailCodeSent(false);
      setEmailOtpCode("");
      setEmailVerificationToken("");
      setEmailNotice("");
      setSignupPassword("");
      setSignupPasswordConfirm("");
      setContactPhone("");
      setFsaPrefixes("");
      setProofOfAddressDoc(null);
      setArticlesDoc(null);
    } catch (err) {
      setApplyError(
        err instanceof Error ? err.message : "Failed to submit application."
      );
    } finally {
      setApplying(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Sign-in / Session Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons
              name={contractor ? "shield-checkmark" : "key"}
              size={18}
              color={COLORS.emerald}
            />
            <Text style={styles.cardTitle}>
              {contractor
                ? "Verified Contractor Account"
                : "Verified Contractor Sign-In"}
            </Text>
          </View>

          {contractor ? (
            <View style={styles.activeSession}>
              <Text style={styles.sessionBiz}>{contractor.businessName}</Text>
              <Text style={styles.sessionId}>
                ID: {contractor.contractorId} · Available Credits: {leadCredits}
              </Text>
              <Text style={styles.sessionNote}>
                Your Bearer session is stored securely on this device. Each
                claimed GTA lead slot uses 1 Lead Credit.
              </Text>
              <Pressable onPress={() => void handleLogout()} style={styles.logoutBtn}>
                <Ionicons name="log-out-outline" size={16} color={COLORS.red} />
                <Text style={styles.logoutText}>Sign Out</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.formStack}>
              <Text style={styles.cardDesc}>
                Sign in with your approved dispatch email and password (or Access
                Code) to unlock GTA homeowner contact details.
              </Text>
              <View style={styles.chipsWrap}>
                <Pressable
                  onPress={() => setLoginMethod("password")}
                  style={[
                    styles.chip,
                    loginMethod === "password" && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      loginMethod === "password" && styles.chipTextActive,
                    ]}
                  >
                    Password
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setLoginMethod("accessCode")}
                  style={[
                    styles.chip,
                    loginMethod === "accessCode" && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      loginMethod === "accessCode" && styles.chipTextActive,
                    ]}
                  >
                    Access Code
                  </Text>
                </Pressable>
              </View>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="dispatch@company.ca"
                placeholderTextColor={COLORS.inkMuted}
                autoCapitalize="none"
                style={styles.input}
              />
              {loginMethod === "password" ? (
                <PasswordField
                  value={passwordLogin}
                  onChangeText={setPasswordLogin}
                  placeholder="Account password"
                />
              ) : (
                <PasswordField
                  value={accessCode}
                  onChangeText={setAccessCode}
                  placeholder="Access Code (HD-PRO-...)"
                  autoCapitalize="characters"
                />
              )}
              {loginError ? (
                <Text style={styles.errorText}>{loginError}</Text>
              ) : null}
              <Pressable
                onPress={() => void handleLogin()}
                disabled={loggingIn}
                style={styles.primaryBtn}
              >
                {loggingIn ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <Text style={styles.primaryBtnText}>Sign In to Pro Portal</Text>
                )}
              </Pressable>
            </View>
          )}
        </View>

        {/* Apply to Join Network */}
        {/* Lead Credits & 4-Method Checkout */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="card" size={18} color={COLORS.emerald} />
            <Text style={styles.cardTitle}>
              Buy Lead Credits (CAD)
            </Text>
          </View>
          <Text style={styles.cardDesc}>
            Pay via Credit Card, Debit Card, Interac e-Transfer, or Payoneer.
          </Text>

          <View style={styles.chipsWrap}>
            {packs.map((pack) => {
              const active = selectedPackId === pack.id;
              return (
                <Pressable
                  key={pack.id}
                  onPress={() => setSelectedPackId(pack.id)}
                  style={[styles.packTile, active && styles.packTileActive]}
                >
                  <Text
                    style={[
                      styles.packName,
                      active && { color: COLORS.emeraldDark },
                    ]}
                  >
                    {pack.name}
                  </Text>
                  <Text style={styles.packPrice}>{pack.amountCadDisplay}</Text>
                  <Text style={styles.packCredits}>
                    {pack.credits} Credit{pack.credits === 1 ? "" : "s"}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Payment Method</Text>
          <View style={styles.chipsWrap}>
            {(
              [
                { id: "credit_card", label: "Credit Card" },
                { id: "debit_card", label: "Debit Card" },
                { id: "interac", label: "Interac e-Transfer" },
                { id: "payoneer", label: "Payoneer" },
              ] as const
            ).map((m) => {
              const active = selectedMethod === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setSelectedMethod(m.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active && styles.chipTextActive,
                    ]}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {billingError ? (
            <Text style={styles.errorText}>{billingError}</Text>
          ) : null}
          {billingNotice ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{billingNotice}</Text>
            </View>
          ) : null}

          {activeTransfer ? (
            <View style={styles.transferBox}>
              <Text style={styles.transferTitle}>
                Ref: {activeTransfer.referenceCode} ·{" "}
                {activeTransfer.amountCadDisplay} → {activeTransfer.depositEmail}
              </Text>
              {activeTransfer.steps.map((s) => (
                <Text key={s} style={styles.transferStep}>
                  • {s}
                </Text>
              ))}
              <TextInput
                value={proofRef}
                onChangeText={setProofRef}
                placeholder="Paste Interac Confirmation # / Payoneer Tx ID"
                placeholderTextColor={COLORS.inkMuted}
                style={styles.input}
              />
              <Pressable
                onPress={() => void handleMobileProof()}
                disabled={savingProof}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {savingProof ? "Saving..." : "Submit Confirmation"}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable
            onPress={() => void handleMobileCheckout()}
            disabled={!contractor || checkingOut}
            style={[
              styles.emeraldBtn,
              (!contractor || checkingOut) && { opacity: 0.55 },
            ]}
          >
            {checkingOut ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>
                {!contractor
                  ? "Sign In Above to Purchase Credits"
                  : selectedMethod === "credit_card" ||
                    selectedMethod === "debit_card"
                  ? "Proceed to Card Checkout"
                  : selectedMethod === "interac"
                  ? "Get Interac Instructions"
                  : "Get Payoneer Instructions"}
              </Text>
            )}
          </Pressable>

          {orders.length > 0 ? (
            <View style={styles.ordersList}>
              <Text style={styles.label}>Recent Orders</Text>
              {orders.slice(0, 4).map((o) => (
                <View key={o.id} style={styles.appRow}>
                  <View style={styles.flexOne}>
                    <Text style={styles.appBiz}>
                      {o.referenceCode} · {o.packName}
                    </Text>
                    <Text style={styles.appMeta}>
                      ${(o.amountCadCents / 100).toFixed(0)} CAD · {o.paymentMethod}
                    </Text>
                  </View>
                  <View style={styles.appStatusBadge}>
                    <Text style={styles.appStatusText}>{o.status}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="briefcase" size={18} color={COLORS.emerald} />
            <Text style={styles.cardTitle}>
              Apply to Join Hero.direct GTA
            </Text>
          </View>
          <Text style={styles.cardDesc}>
            Licensed Ontario contractors pay zero monthly retainers — only
            verified GTA leads capped at 3 pros.
          </Text>

          <Text style={styles.label}>Business Name *</Text>
          <TextInput
            value={bizName}
            onChangeText={setBizName}
            placeholder="Maple Ridge Heating & Cooling Inc."
            placeholderTextColor={COLORS.inkMuted}
            style={styles.input}
          />

          <Text style={styles.label}>Primary Trade</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {GTA_SERVICES.map((svc) => {
              const active = tradeSlug === svc.slug;
              return (
                <Pressable
                  key={svc.slug}
                  onPress={() => setTradeSlug(svc.slug)}
                  style={[styles.chip, active && styles.chipActive]}
                >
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

          <Text style={styles.label}>Primary GTA Region</Text>
          <View style={styles.chipsWrap}>
            {APPLY_REGIONS.map((reg) => {
              const active = primaryRegion === reg;
              return (
                <Pressable
                  key={reg}
                  onPress={() => setPrimaryRegion(reg)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      active && styles.chipTextActive,
                    ]}
                  >
                    {reg}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>
            License / WSIB # (TSSA, ECRA/ESA, 306A)
          </Text>
          <TextInput
            value={licenseNumber}
            onChangeText={setLicenseNumber}
            placeholder="e.g. TSSA #00091234"
            placeholderTextColor={COLORS.inkMuted}
            style={styles.input}
          />

          <Text style={styles.label}>
            Dispatch Email & 6-Digit Verification *
          </Text>
          <TextInput
            value={contactEmail}
            editable={!emailVerificationToken}
            onChangeText={(v) => {
              setContactEmail(v);
              setEmailCodeSent(false);
              setEmailVerificationToken("");
            }}
            placeholder="dispatch@yourcompany.ca"
            placeholderTextColor={COLORS.inkMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
          />
          {emailVerificationToken ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                Email Verified ✓ ({contactEmail.trim().toLowerCase()})
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => void handleSendMobileEmailCode()}
              disabled={sendingEmailCode}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {sendingEmailCode
                  ? "Sending Code..."
                  : emailCodeSent
                  ? "Resend 6-Digit Code"
                  : "Send Verification Code"}
              </Text>
            </Pressable>
          )}

          {emailCodeSent && !emailVerificationToken ? (
            <View style={styles.formStack}>
              <TextInput
                value={emailOtpCode}
                onChangeText={(v) => setEmailOtpCode(v.replace(/\D/g, ""))}
                placeholder="Enter 6-digit code"
                placeholderTextColor={COLORS.inkMuted}
                keyboardType="number-pad"
                maxLength={6}
                style={styles.input}
              />
              <Pressable
                onPress={() => void handleVerifyMobileEmailCode()}
                disabled={verifyingEmailCode}
                style={styles.emeraldBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {verifyingEmailCode ? "Verifying..." : "Verify Code"}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {emailNotice ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>{emailNotice}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Create Account Password *</Text>
          <PasswordField
            value={signupPassword}
            onChangeText={setSignupPassword}
            placeholder="Min 8 characters"
          />

          <Text style={styles.label}>Confirm Password *</Text>
          <PasswordField
            value={signupPasswordConfirm}
            onChangeText={setSignupPasswordConfirm}
            placeholder="Repeat password"
          />

          <Text style={styles.label}>Dispatch Phone</Text>
          <TextInput
            value={contactPhone}
            onChangeText={setContactPhone}
            placeholder="(416) 555-0199"
            placeholderTextColor={COLORS.inkMuted}
            keyboardType="phone-pad"
            style={styles.input}
          />

          <Text style={styles.label}>Target Postal Prefixes (FSA)</Text>
          <TextInput
            value={fsaPrefixes}
            onChangeText={setFsaPrefixes}
            placeholder="M1, M4, L5B, L4W"
            placeholderTextColor={COLORS.inkMuted}
            autoCapitalize="characters"
            style={styles.input}
          />

          <Text style={styles.label}>
            1. Proof of Address (Bank Statement / Driver&apos;s Licence) *
          </Text>
          <Pressable
            onPress={() => void pickVerificationDoc("address")}
            style={styles.docPickerBtn}
          >
            <Ionicons
              name={proofOfAddressDoc ? "document-attach" : "cloud-upload-outline"}
              size={18}
              color={COLORS.emerald}
            />
            <Text style={styles.docPickerText} numberOfLines={1}>
              {proofOfAddressDoc
                ? proofOfAddressDoc.name
                : "Tap to upload PDF or Photo (max 2 MB)"}
            </Text>
          </Pressable>

          <Text style={styles.label}>2. Articles of Incorporation *</Text>
          <Pressable
            onPress={() => void pickVerificationDoc("articles")}
            style={styles.docPickerBtn}
          >
            <Ionicons
              name={articlesDoc ? "document-attach" : "cloud-upload-outline"}
              size={18}
              color={COLORS.emerald}
            />
            <Text style={styles.docPickerText} numberOfLines={1}>
              {articlesDoc
                ? articlesDoc.name
                : "Tap to upload PDF or Photo (max 2 MB)"}
            </Text>
          </Pressable>

          {applyError ? (
            <Text style={styles.errorText}>{applyError}</Text>
          ) : null}

          {applySuccess ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                Application submitted ({applySuccess.id}) for{" "}
                {applySuccess.businessName}. Status: {applySuccess.status}.
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => void handleApply()}
            disabled={applying}
            style={styles.emeraldBtn}
          >
            {applying ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Text style={styles.primaryBtnText}>
                Submit Contractor Application
              </Text>
            )}
          </Pressable>
        </View>

        {/* Recent Applications */}
        {applications.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              Recent GTA Network Applications ({applications.length})
            </Text>
            {applications.slice(0, 5).map((app) => (
              <View key={app.id} style={styles.appRow}>
                <View style={styles.flexOne}>
                  <Text style={styles.appBiz}>{app.businessName}</Text>
                  <Text style={styles.appMeta}>
                    {app.tradeSlug.toUpperCase()} · {app.primaryRegion}
                  </Text>
                </View>
                <View style={styles.appStatusBadge}>
                  <Text style={styles.appStatusText}>{app.status}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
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
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  cardDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkSecondary,
  },
  formStack: {
    gap: 10,
  },
  activeSession: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  sessionBiz: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  sessionId: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.emeraldDark,
  },
  sessionNote: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.redBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 6,
  },
  logoutText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.red,
  },
  label: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.inkPrimary,
    marginTop: 2,
  },
  input: {
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.inkPrimary,
  },
  chipsRow: {
    gap: 7,
    paddingVertical: 2,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  chip: {
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.inkPrimary,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  primaryBtn: {
    backgroundColor: COLORS.slateDark,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 2,
  },
  emeraldBtn: {
    backgroundColor: COLORS.emerald,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.white,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.red,
  },
  successBox: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: COLORS.emeraldDark,
  },
  appRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 11,
  },
  appBiz: {
    fontSize: 13.5,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  appMeta: {
    fontSize: 11.5,
    color: COLORS.inkSecondary,
    marginTop: 2,
  },
  appStatusBadge: {
    backgroundColor: COLORS.emeraldBg,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  appStatusText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.emeraldDark,
    textTransform: "capitalize",
  },
  packTile: {
    width: "48%",
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  packTileActive: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emerald,
  },
  packName: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.inkMuted,
    textTransform: "uppercase",
  },
  packPrice: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.inkPrimary,
  },
  packCredits: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.emeraldDark,
  },
  transferBox: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  transferTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: COLORS.emeraldDark,
  },
  transferStep: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.inkSecondary,
  },
  ordersList: {
    gap: 6,
    marginTop: 4,
  },
  docPickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  docPickerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.inkPrimary,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.slateSoft,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingLeft: 13,
    paddingRight: 8,
  },
  passwordInputInner: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 13.5,
    fontWeight: "600",
    color: COLORS.inkPrimary,
  },
  eyeBtn: {
    padding: 6,
  },
});

function PasswordField({
  value,
  onChangeText,
  placeholder,
  autoCapitalize = "none",
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  autoCapitalize?: "none" | "characters";
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.passwordWrap}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.inkMuted}
        secureTextEntry={!visible}
        autoCapitalize={autoCapitalize}
        style={styles.passwordInputInner}
      />
      <Pressable
        onPress={() => setVisible((v) => !v)}
        accessibilityLabel={visible ? "Hide password" : "Show password"}
        style={styles.eyeBtn}
      >
        <Ionicons
          name={visible ? "eye-off-outline" : "eye-outline"}
          size={19}
          color={COLORS.inkMuted}
        />
      </Pressable>
    </View>
  );
}
