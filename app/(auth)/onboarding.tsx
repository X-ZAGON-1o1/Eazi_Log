import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";

// Replace with your background video asset path or remote URI
const videoSource = require("../../assets/videos/onboarding-bg.mp4");

export default function OnboardingScreen() {
  const router = useRouter();
  const { isLoading: authLoading } = useAuth();

  // Initialize background video player
  const player = useVideoPlayer(videoSource, (playerInstance) => {
    playerInstance.loop = true;
    playerInstance.muted = true;
    playerInstance.play();
  });

  const handleGetStarted = async () => {
    try {
      await AsyncStorage.setItem("has_onboarded", "true");
    } catch (e) {
      console.warn("Failed to save onboarding flag:", e);
    }
    router.replace("/(auth)/register" as any);
  };

  const handleLogIn = async () => {
    try {
      await AsyncStorage.setItem("has_onboarded", "true");
    } catch (e) {
      console.warn("Failed to save onboarding flag:", e);
    }
    router.replace("/(auth)/login" as any);
  };

  if (authLoading) {
    return (
      <View style={styles.splashContainer}>
        <ActivityIndicator size="large" color="#0F3764" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Light status bar icons for legibility against the video */}
      <StatusBar style="light" />

      {/* 1. Fullscreen Looping Video Layer */}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls={false}
        contentFit="cover"
      />

      {/* 2. Dark Overlay for Text Readability */}
      <View style={styles.videoOverlay} />

      {/* 3. Foreground Content */}
      <SafeAreaView style={styles.safeArea}>
        {/* Main Content Area */}
        <View style={styles.content}>
          {/* Text Details */}
          <View style={styles.textContainer}>
            {/* Tag Badge */}
            <View style={styles.tagBadge}>
              <Text style={styles.tagBadgeText}>Built for all businesses</Text>
            </View>

            {/* Heading */}
            <Text style={styles.heading}>
              Run your Business with Confidence.
            </Text>

            {/* Subheading */}
            <Text style={styles.subheading}>
              Sales, stock, suppliers and your team all organized in one simple
              place.
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          {/* Get Started Button */}
          <TouchableOpacity
            style={styles.primaryButton}
            activeOpacity={0.85}
            onPress={handleGetStarted}
          >
            <Text style={styles.primaryButtonText}>Get Started</Text>
          </TouchableOpacity>

          {/* Log In Button */}
          <TouchableOpacity
            style={styles.secondaryButton}
            activeOpacity={0.7}
            onPress={handleLogIn}
          >
            <Text style={styles.secondaryButtonText}>Log In</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.logocontainer}>
          <Image 
            source={require("@/assets/images/xtragon.png")}
            style={styles.image}
          />
        </View>
        <View>
          <Text style={styles.version}>Version 1.0.0</Text>
        </View>
        <View></View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({

  logocontainer: { justifyContent: 'center', alignItems: 'center',  height: 70,   },
  image: { width: '150%', height: '150%',
     aspectRatio: 1, // Keeps it a square (adjust to match your image's width/height ratio)
    },
  

  container: {
    flex: 1,
    backgroundColor: "#000000",
  },
  videoOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.4)", // Dark tint over video
  },
  safeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  splashContainer: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: "flex-end",
    paddingBottom: 24,
  },
  textContainer: {
    alignItems: "flex-start",
  },
  tagBadge: {
    backgroundColor: "rgba(220, 235, 254, 0.9)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    marginBottom: 16,
  },
  tagBadgeText: {
    color: "#1D4ED8",
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  heading: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    marginBottom: 12,
  },
  subheading: {
    fontSize: 16,
    lineHeight: 24,
    color: "rgba(255, 255, 255, 0.85)",
    fontWeight: "400",
    maxWidth: "95%",
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: "#3752E6",
    height: 52,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  secondaryButton: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    height: 52,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#3752E6",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  version: {
    color: "gray",
    fontSize: 8,
    textAlign: "center",
  },
});
