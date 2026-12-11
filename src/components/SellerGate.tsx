import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card } from './ui';
import { useSeller } from '../features/store';
import { colors, ui } from '../theme';
import AuthScreen from '../screens/AuthScreen';

export function SellerGate({ children }: { children: React.ReactNode }) {
  const seller = useSeller();
  if (seller.phase === 'signed_out') return <AuthScreen />;
  if (seller.phase === 'ready') return <>{children}</>;
  if (seller.phase === 'loading' || seller.phase === 'restoring') return <View accessibilityLiveRegion="polite" accessibilityLabel="Đang tải dữ liệu" style={[ui.page, { alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 }]}>
    <ActivityIndicator color={colors.primary} />
    <Text style={[ui.body, { textAlign: 'center' }]}>Đang tải dữ liệu</Text>
  </View>;
  return <View style={[ui.page, { alignItems: 'center', justifyContent: 'center', padding: 20 }]}>
    <Card style={{ width: '100%', maxWidth: 440 }}>
      <Text accessibilityRole="header" style={ui.title}>{seller.phase === 'empty' ? 'Chưa có cửa hàng' : 'Chưa tải được dữ liệu'}</Text>
      <Text accessibilityRole={seller.phase === 'error' ? 'alert' : undefined} style={ui.body}>{seller.phase === 'empty' ? 'Tài khoản chưa có cửa hàng đang hoạt động. Tạo cửa hàng để bắt đầu sử dụng Seller. Nếu cửa hàng đã bị khóa, vui lòng liên hệ quản trị viên.' : seller.error}</Text>
      {seller.phase === 'empty' && <>
        {!!seller.error && <Text accessibilityRole="alert" style={ui.body}>{seller.error}</Text>}
        <Button title="Tạo cửa hàng" onPress={() => void seller.onboard()} />
      </>}
      <Button title="Tải lại" onPress={() => void seller.reload()} />
      <Button title="Đăng xuất" secondary onPress={() => void seller.logout()} />
    </Card>
  </View>;
}

