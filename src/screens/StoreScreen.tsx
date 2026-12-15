import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Link } from 'expo-router';
import { ArrowLeft, ChevronRight, FileText, LogOut, Wallet, Warehouse } from 'lucide-react-native';
import { Card } from '../components/ui';
import { StoreProfileEditor } from '../components/store/StoreProfileEditor';
import { useSeller } from '../features/store';
import { colors, sectionHeading, ui } from '../theme';
import { WebAppInstallButton } from '../components/WebAppInstallButton';

export default function StoreScreen({ settings = false, warehouse = false }: { settings?: boolean; warehouse?: boolean }) {
  const { shop, stores, selectStore, logout } = useSeller();
  const loggingOut = useRef(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const signOut = async () => {
    if (loggingOut.current) return;
    loggingOut.current = true; setLogoutBusy(true);
    try { await logout(); }
    finally { loggingOut.current = false; setLogoutBusy(false); }
  };
  const [editing, setEditing] = useState(false);
  const [warehouseKind, setWarehouseKind] = useState<'pickup' | 'return'>('pickup');
  const small = useWindowDimensions().width < 600;
  return <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={ui.page} contentContainerStyle={[styles.content, small && styles.mobileContent]}>
    {settings && <Text accessibilityRole="header" style={ui.title}>Cài đặt</Text>}
    {settings && <Link href="/wallet" asChild><Pressable accessibilityRole="link" accessibilityLabel="Ví của shop" style={styles.settingsLink}><Wallet size={22} color={colors.primaryInk} /><View style={styles.linkBody}><Text style={ui.label}>Ví</Text><Text style={ui.small}>Theo dõi tiền thực nhận và khoản thu chờ về sau 7 ngày.</Text></View><ChevronRight size={20} color={colors.muted} /></Pressable></Link>}
    {warehouse && <View style={styles.warehouseHeading}><Link href="/settings" asChild><Pressable accessibilityRole="link" accessibilityLabel="Quay lại cài đặt" style={styles.back}><ArrowLeft size={22} color={colors.text} /></Pressable></Link><Text accessibilityRole="header" style={ui.title}>Địa chỉ kho hàng</Text></View>}
    {warehouse && <View accessibilityRole="tablist" accessibilityLabel="Loại địa chỉ kho hàng" style={styles.choices}>{([{ id: 'pickup', label: 'Địa chỉ lấy hàng' }, { id: 'return', label: 'Địa chỉ trả hàng' }] as const).map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: warehouseKind === item.id, disabled: editing }} disabled={editing} onPress={() => setWarehouseKind(item.id)} style={[styles.choice, styles.warehouseTab, warehouseKind === item.id && styles.selected]}><Text style={[ui.label, warehouseKind === item.id && { color: colors.primaryInk }]}>{item.label}</Text></Pressable>)}</View>}
    {settings && <Link href="/warehouse-addresses" asChild><Pressable accessibilityRole="link" accessibilityLabel="Quản lý địa chỉ kho hàng" style={styles.settingsLink}><Warehouse size={22} color={colors.primaryInk} /><View style={styles.linkBody}><Text style={ui.label}>Địa chỉ kho hàng</Text><Text style={ui.small}>Chọn địa chỉ lấy hàng và trả hàng từ các chi nhánh.</Text></View><ChevronRight size={20} color={colors.muted} /></Pressable></Link>}
    {!settings && !warehouse && stores.length > 1 && <Card><Text {...sectionHeading} style={ui.title}>Cửa hàng đang quản lý</Text><View style={styles.choices}>{stores.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: shop.id === item.id, disabled: editing }} disabled={editing} onPress={() => void selectStore(item.id)} style={({ pressed }) => [styles.choice, shop.id === item.id && styles.selected, pressed && { opacity: .7 }]}><Text style={ui.label}>{item.name}</Text></Pressable>)}</View>{editing && <Text style={ui.small}>Lưu hoặc hủy chỉnh sửa trước khi đổi cửa hàng.</Text>}</Card>}
    {settings && <Link href="/seller-regulations" asChild><Pressable accessibilityRole="link" accessibilityLabel="Quy định dành cho nhà bán hàng" style={styles.settingsLink}><FileText size={22} color={colors.primaryInk} /><View style={styles.linkBody}><Text style={ui.label}>Quy định dành cho nhà bán hàng</Text><Text style={ui.small}>Quyền, trách nhiệm và chính sách hoạt động trên Sàn.</Text></View><ChevronRight size={20} color={colors.muted} /></Pressable></Link>}
    <StoreProfileEditor key={shop.id} storeId={shop.id} onEditingChange={setEditing} settingsOnly={settings} branchesOnly={warehouse} warehouseKind={warehouseKind} />
    {settings && <WebAppInstallButton variant="card" disabled={logoutBusy} />}
    {settings && <Pressable accessibilityRole="button" accessibilityLabel="Đăng xuất" accessibilityState={{ disabled: logoutBusy, busy: logoutBusy }} disabled={logoutBusy} onPress={signOut} style={({ pressed }) => [styles.settingsLink, (pressed || logoutBusy) && { opacity: .6 }]}>
      <LogOut size={22} color={colors.primaryInk} /><View style={styles.linkBody}><Text style={[ui.label, { color: colors.primaryInk }]}>{logoutBusy ? 'Đang đăng xuất…' : 'Đăng xuất'}</Text><Text style={ui.small}>Xóa phiên đăng nhập và dữ liệu tài khoản trên thiết bị này.</Text></View>
    </Pressable>}
  </ScrollView>;
}

const styles = StyleSheet.create({ content: { width: '100%', maxWidth: 1280, alignSelf: 'center', padding: 20, gap: 12, paddingBottom: 28 }, mobileContent: { padding: 10, gap: 10, paddingBottom: 20 }, choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { minHeight: 44, borderRadius: 8, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 }, selected: { backgroundColor: colors.primarySoft, borderColor: '#E9AAA7' },
  settingsLink: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, minHeight: 68 }, linkBody: { flex: 1, gap: 6 }, warehouseHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, warehouseTab: { flex: 1, alignItems: 'center' },
});
