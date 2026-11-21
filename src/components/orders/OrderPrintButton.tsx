import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { Printer } from 'lucide-react-native';
import { Button } from '../ui';
import { canPrintOrder, printOrder } from '../../features/print-order';
import type { OrderDetail } from '../../features/order-detail';
import type { Shop } from '../../features/model';
import { colors, ui } from '../../theme';

export function OrderPrintButton({ order, shop, disabled }: { order: OrderDetail; shop: Shop; disabled?: boolean }) {
  const [error, setError] = useState('');
  if (!canPrintOrder) return null;
  return <View style={{ gap: 6, maxWidth: 360 }}><Button compact secondary title="In phiếu đơn hàng" disabled={disabled} icon={<Printer size={16} color={colors.primaryInk} />} onPress={() => {
    setError('');
    try { printOrder(order, shop); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Không mở được phiếu in. Vui lòng thử lại.'); }
  }} />{!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}</View>;
}
