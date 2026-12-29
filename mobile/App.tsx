import React, { useCallback, useEffect, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { AppRole, RoleHeader } from "./src/components/RoleHeader";
import {
  SignedInContractor,
  fetchContractorSession,
} from "./src/lib/api";
import {
  SavedLeadReceipt,
  appendSavedLeadReceipt,
  clearContractorToken,
  loadContractorToken,
  loadSavedLeadReceipts,
  saveContractorToken,
} from "./src/lib/storage";
import { COLORS } from "./src/lib/theme";
import { ExploreScreen } from "./src/screens/ExploreScreen";
import { HomeownerHomeScreen } from "./src/screens/HomeownerHomeScreen";
import { ProAccountScreen } from "./src/screens/ProAccountScreen";
import { ProInboxScreen } from "./src/screens/ProInboxScreen";
import { QuoteFunnelScreen, QuotePrefill } from "./src/screens/QuoteFunnelScreen";

type HomeownerTab = "home" | "quote" | "explore";
type ProTab = "inbox" | "account";

export default function App() {
  const [role, setRole] = useState<AppRole>("homeowner");
  const [homeTab, setHomeTab] = useState<HomeownerTab>("home");
  const [proTab, setProTab] = useState<ProTab>("inbox");
  const [exploreInitialTab, setExploreInitialTab] = useState<
    "services" | "cities"
  >("services");
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);

  const [recentReceipts, setRecentReceipts] = useState<SavedLeadReceipt[]>([]);
  const [proToken, setProToken] = useState<string | null>(null);
  const [contractor, setContractor] = useState<SignedInContractor | null>(null);

  // Restore saved homeowner receipts & verified contractor token on mount
  useEffect(() => {
    void (async () => {
      const [receipts, storedToken] = await Promise.all([
        loadSavedLeadReceipts(),
        loadContractorToken(),
      ]);
      setRecentReceipts(receipts);

      if (storedToken) {
        try {
          const res = await fetchContractorSession(storedToken);
          if (res.authenticated && res.contractor) {
            setProToken(storedToken);
            setContractor(res.contractor);
          } else {
            await clearContractorToken();
          }
        } catch {
          // Keep token if offline; user can retry on Pro Portal refresh.
          setProToken(storedToken);
        }
      }
    })();
  }, []);

  // Return to main tab on Android hardware back button
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (role === "homeowner" && homeTab !== "home") {
        setHomeTab("home");
        return true;
      }
      if (role === "pro" && proTab !== "inbox") {
        setProTab("inbox");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [role, homeTab, proTab]);

  const handleStartQuote = useCallback(
    (opts?: {
      serviceSlug?: string;
      citySlug?: string;
      postalCode?: string;
      urgency?: string;
    }) => {
      setQuotePrefill({
        ...opts,
        nonce: Date.now(),
      });
      setRole("homeowner");
      setHomeTab("quote");
    },
    []
  );

  const handleOpenExplore = useCallback(
    (tab: "services" | "cities" = "services") => {
      setExploreInitialTab(tab);
      setRole("homeowner");
      setHomeTab("explore");
    },
    []
  );

  const handleLeadSubmitted = useCallback((receipt: SavedLeadReceipt) => {
    void (async () => {
      const updated = await appendSavedLeadReceipt(receipt);
      setRecentReceipts(updated);
    })();
  }, []);

  const handleSignedIn = useCallback(
    async (signedIn: SignedInContractor, token: string) => {
      await saveContractorToken(token);
      setProToken(token);
      setContractor(signedIn);
      setProTab("inbox");
    },
    []
  );

  const handleSignedOut = useCallback(async () => {
    await clearContractorToken();
    setProToken(null);
    setContractor(null);
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <StatusBar style="dark" />
        <RoleHeader
          role={role}
          onChangeRole={setRole}
          proSignedInName={contractor?.businessName}
        />

        <View style={styles.body}>
          {role === "homeowner" ? (
            homeTab === "home" ? (
              <HomeownerHomeScreen
                recentReceipts={recentReceipts}
                onStartQuote={handleStartQuote}
                onOpenExplore={handleOpenExplore}
              />
            ) : homeTab === "quote" ? (
              <QuoteFunnelScreen
                key={quotePrefill?.nonce ?? 0}
                prefill={quotePrefill}
                onLeadSubmitted={handleLeadSubmitted}
              />
            ) : (
              <ExploreScreen
                key={exploreInitialTab}
                initialTab={exploreInitialTab}
                onStartQuote={handleStartQuote}
              />
            )
          ) : proTab === "inbox" ? (
            <ProInboxScreen
              contractor={contractor}
              token={proToken}
              onGoToProAccount={() => setProTab("account")}
            />
          ) : (
            <ProAccountScreen
              contractor={contractor}
              token={proToken}
              onSignedIn={handleSignedIn}
              onSignedOut={handleSignedOut}
            />
          )}
        </View>

        {/* Bottom Role-Aware Tab Bar */}
        <View style={styles.tabBar}>
          {role === "homeowner" ? (
            <>
              <TabButton
                label="Home"
                icon={homeTab === "home" ? "home" : "home-outline"}
                active={homeTab === "home"}
                onPress={() => setHomeTab("home")}
              />
              <TabButton
                label="Get Quote"
                icon={homeTab === "quote" ? "add-circle" : "add-circle-outline"}
                active={homeTab === "quote"}
                onPress={() => setHomeTab("quote")}
              />
              <TabButton
                label="GTA Directory"
                icon={homeTab === "explore" ? "grid" : "grid-outline"}
                active={homeTab === "explore"}
                onPress={() => setHomeTab("explore")}
              />
            </>
          ) : (
            <>
              <TabButton
                label="Lead Inbox"
                icon={proTab === "inbox" ? "flash" : "flash-outline"}
                active={proTab === "inbox"}
                onPress={() => setProTab("inbox")}
              />
              <TabButton
                label={contractor ? "Pro Account" : "Sign In / Apply"}
                icon={
                  proTab === "account"
                    ? "person-circle"
                    : "person-circle-outline"
                }
                active={proTab === "account"}
                onPress={() => setProTab("account")}
              />
            </>
          )}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function TabButton({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.tabBtn}>
      <Ionicons
        name={icon}
        size={21}
        color={active ? COLORS.emerald : COLORS.inkMuted}
      />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    paddingBottom: 6,
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 4,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.inkMuted,
  },
  tabLabelActive: {
    color: COLORS.emerald,
  },
});
