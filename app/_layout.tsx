import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SellerProvider } from '../src/features/store';
import { colors } from '../src/theme';
import { DesktopHeader } from '../src/components/DesktopHeader';
import { SellerGate } from '../src/components/SellerGate';
import { MobileNavigation } from '../src/components/MobileNavigation';

export default function RootLayout() {
  return <SafeAreaProvider><SellerProvider>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <SellerGate>
      <DesktopHeader />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      <MobileNavigation />
      </SellerGate>
    </SafeAreaView>
  </SellerProvider></SafeAreaProvider>;
}

export { SystemErrorBoundary as ErrorBoundary } from '../src/components/system-error/SystemErrorScreen';
