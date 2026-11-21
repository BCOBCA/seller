import React from 'react';
import { View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { colors } from '../theme';

export function NotificationBell({ unread, color, mobile = false }: { unread: boolean; color: string; mobile?: boolean }) {
  return <View style={{ position: 'relative' }}>
    <Bell size={22} color={color} strokeWidth={1.7} aria-hidden />
    {unread && <View accessibilityLabel="Có thông báo chưa đọc" style={{ position: 'absolute', right: -3, top: -2, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: mobile ? colors.surface : colors.primary, backgroundColor: mobile ? colors.primaryInk : '#FFE18A' }} />}
  </View>;
}
