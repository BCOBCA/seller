import React from 'react';
import { Tabs } from 'expo-router';
import { colors } from '../../src/theme';
import { sellerTabs } from '../../src/navigation/tabs';

export default function TabsLayout() {
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.primaryInk,
    tabBarInactiveTintColor: colors.muted,
    tabBarShowLabel: true,
    tabBarLabelPosition: 'below-icon',
    tabBarStyle: {
      display: 'none',
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      height: 0,
      paddingTop: 4,
      paddingBottom: 0,
    },
    tabBarLabelStyle: {
      fontSize: 12,
      lineHeight: 16,
      minHeight: 16,
      marginTop: 2,
      flexShrink: 0,
      fontWeight: '600',
    },
  }}>
    {sellerTabs.filter(tab => tab.name !== 'messages').map(({ name, title, Icon }) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Icon color={color} size={size} /> }} />)}
  </Tabs>;
}
