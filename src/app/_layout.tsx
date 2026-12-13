import {
  Baloo2_500Medium,
  Baloo2_600SemiBold,
  Baloo2_700Bold,
  Baloo2_800ExtraBold,
} from '@expo-google-fonts/baloo-2';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LaunchScreen } from '../components/LaunchScreen';
import { AppProvider, useApp } from '../context/AppContext';
import { FONTS } from '../theme/fonts';
import { UI } from '../theme/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { loaded } = useApp();

  return (
    <View style={{ flex: 1, backgroundColor: UI.bg }}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: UI.bg },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="shop" />
      </Stack>
      <LaunchScreen
        ready={loaded}
        title="Bottle Tide"
        background={UI.bg}
        titleColor="#F0F8FF"
        subtleColor="#8CAABE"
        titleFont={FONTS.extraBold}
        brandFont={FONTS.extraBold}
      />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [FONTS.medium]: Baloo2_500Medium,
    [FONTS.semiBold]: Baloo2_600SemiBold,
    [FONTS.bold]: Baloo2_700Bold,
    [FONTS.extraBold]: Baloo2_800ExtraBold,
  });
  const fontsDone = fontsLoaded || Boolean(fontError);

  // The launch screen takes over from the native splash once fonts are in.
  useEffect(() => {
    if (fontsDone) SplashScreen.hideAsync().catch(() => {});
  }, [fontsDone]);

  if (!fontsDone) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootNavigator />
      </AppProvider>
    </SafeAreaProvider>
  );
}
