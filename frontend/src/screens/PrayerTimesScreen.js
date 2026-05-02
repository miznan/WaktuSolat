import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Animated,
  useColorScheme,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Location from "expo-location";
import {
  requestLocationPermission,
  getCurrentLocation,
  getLocationName,
} from "../services/locationService";
import {
  fetchPrayerTimes,
  refreshPrayerTimes,
  checkApiHealth,
} from "../services/prayerTimeService";

// MD3 Color Palette
const COLORS = {
  light: {
    primary: "#0066CC",
    secondary: "#00A878",
    tertiary: "#FF6B35",
    error: "#B3261E",
    surface: "#FFFBFE",
    surfaceContainer: "#F7EFF5",
    onSurface: "#1C1B1F",
    onSurfaceVariant: "#49454E",
    outline: "#79747E",
    bg: "#FFFBFE",
  },
  dark: {
    primary: "#80CCFF",
    secondary: "#5FDD9B",
    tertiary: "#FFB380",
    error: "#F2B8B5",
    surface: "#1C1B1F",
    surfaceContainer: "#2C2C30",
    onSurface: "#E8DEF8",
    onSurfaceVariant: "#CCC7D0",
    outline: "#99919E",
    bg: "#121218",
  },
};

// Prayer-specific accent colors
const PRAYER_COLORS = {
  imsak: { light: "#6B5B95", dark: "#C8B6FF" },
  fajr: { light: "#FF6B6B", dark: "#FF9797" },
  dhuhr: { light: "#FFD93D", dark: "#FFDD57" },
  asr: { light: "#6BCB77", dark: "#81C995" },
  maghrib: { light: "#FF9F1C", dark: "#FFB84D" },
  isha: { light: "#264653", dark: "#90E0EF" },
};

const PRAYER_ICONS = {
  imsak: "moon-first-quarter",
  fajr: "sunrise",
  dhuhr: "white-balance-sunny",
  asr: "weather-sunny-alert",
  maghrib: "sunset",
  isha: "moon-waning-crescent",
};

export default function PrayerTimesScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const THEME = isDark ? COLORS.dark : COLORS.light;

  const [location, setLocation] = useState(null);
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const cardAnimations = useRef({}).current;

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeAnimations = (prayerNames) => {
    prayerNames.forEach((name, idx) => {
      cardAnimations[name] = new Animated.ValueXY({
        x: -Dimensions.get("window").width,
        y: 0,
      });
      setTimeout(() => {
        Animated.timing(cardAnimations[name], {
          toValue: { x: 0, y: 0 },
          duration: 400,
          useNativeDriver: false,
        }).start();
      }, idx * 80);
    });
  };

  const initializeApp = async () => {
    try {
      setLoading(true);
      setError(null);

      // Request location permission
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        setError("Location permission denied");
        setLoading(false);
        return;
      }

      // Check API health
      const apiHealthy = await checkApiHealth();
      if (!apiHealthy) {
        setError("API server not accessible");
        setLoading(false);
        return;
      }

      // Get current location
      const currentLocation = await getCurrentLocation();
      if (!currentLocation) {
        setError("Unable to determine location");
        setLoading(false);
        return;
      }

      // Get location name
      const locationName = await getLocationName(
        currentLocation.latitude,
        currentLocation.longitude,
      );

      setLocation(locationName);

      // Fetch prayer times
      const times = await fetchPrayerTimes(
        currentLocation.latitude,
        currentLocation.longitude,
        locationName.name,
      );

      setPrayerTimes(times);
      initializeAnimations([
        "Imsak",
        "Fajr (Subuh)",
        "Dhuhr (Zohor)",
        "Asr (Asar)",
        "Maghrib",
        "Isha (Isyak)",
      ]);
    } catch (err) {
      setError(err.message || "Failed to load prayer times");
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      const currentLocation = await getCurrentLocation();
      if (currentLocation && location) {
        const times = await refreshPrayerTimes(
          location.name,
          currentLocation.latitude,
          currentLocation.longitude,
        );
        setPrayerTimes(times.data || times);
      }
    } catch (err) {
      setError(err.message || "Failed to refresh prayer times");
    } finally {
      setRefreshing(false);
    }
  };

  const PrayerTimeCard = ({ name, time, key: prayerKey }) => {
    const prayerLower = name.toLowerCase().split(" ")[0];
    const accentColor =
      PRAYER_COLORS[prayerLower]?.[isDark ? "dark" : "light"] || THEME.primary;
    const icon = PRAYER_ICONS[prayerLower] || "clock-outline";

    if (!cardAnimations[name]) {
      cardAnimations[name] = new Animated.ValueXY({
        x: -Dimensions.get("window").width,
        y: 0,
      });
    }

    return (
      <Animated.View
        style={[
          styles.card,
          {
            transform: [{ translateX: cardAnimations[name]?.x || 0 }],
            backgroundColor: isDark ? THEME.surfaceContainer : THEME.surface,
            borderLeftColor: accentColor,
            borderLeftWidth: 4,
          },
        ]}
      >
        <View style={styles.cardContent}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: accentColor + "20" },
            ]}
          >
            <MaterialCommunityIcons name={icon} size={24} color={accentColor} />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.prayerName, { color: THEME.onSurface }]}>
              {name}
            </Text>
            <Text style={[styles.prayerTime, { color: accentColor }]}>
              {time || "N/A"}
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: THEME.bg }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text
            style={[
              styles.loadingText,
              { color: THEME.onSurfaceVariant, marginTop: 16 },
            ]}
          >
            Getting prayer times...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: THEME.bg }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={THEME.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {error && (
        <View
          style={[
            styles.errorContainer,
            { backgroundColor: THEME.error + "15", borderColor: THEME.error },
          ]}
        >
          <View style={styles.errorContent}>
            <MaterialCommunityIcons
              name="alert-circle"
              size={24}
              color={THEME.error}
            />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[styles.errorText, { color: THEME.error }]}>
                {error}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: THEME.primary }]}
            onPress={initializeApp}
          >
            <MaterialCommunityIcons name="refresh" size={18} color="#fff" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {location && (
        <View
          style={[styles.headerContainer, { backgroundColor: THEME.primary }]}
        >
          <Text style={styles.locationText}>{location.name}</Text>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString("en-MY", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </Text>
        </View>
      )}

      {prayerTimes && (
        <View style={styles.timesContainer}>
          {Object.entries(prayerTimes).map(([key, time], idx) => {
            const prayerDisplayName = {
              imsak: "Imsak",
              fajr: "Fajr (Subuh)",
              dhuhr: "Dhuhr (Zohor)",
              asr: "Asr (Asar)",
              maghrib: "Maghrib",
              isha: "Isha (Isyak)",
            }[key];

            return prayerDisplayName ? (
              <PrayerTimeCard key={key} name={prayerDisplayName} time={time} />
            ) : null;
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "500",
  },
  errorContainer: {
    margin: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "column",
  },
  errorContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  retryButton: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  retryButtonText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "600",
    fontSize: 14,
  },
  headerContainer: {
    paddingVertical: 24,
    paddingHorizontal: 24,
    paddingTop: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  locationText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  dateText: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    fontWeight: "500",
    opacity: 0.9,
  },
  timesContainer: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 12,
  },
  card: {
    marginHorizontal: 8,
    marginVertical: 6,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  textContainer: {
    flex: 1,
  },
  prayerName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
    opacity: 0.8,
  },
  prayerTime: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});
