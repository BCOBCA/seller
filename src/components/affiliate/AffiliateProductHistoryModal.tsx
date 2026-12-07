import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { Button, Chips, Field, SearchField } from '../ui';
import { affiliateHistoryPath, affiliateHistoryState, readAffiliateHistoryPage, type AffiliateHistoryFilters } from '../../features/affiliate';
import { useVoucherResource } from '../../features/use-vouchers';
import { colors, ui } from '../../theme';

const actions = [{ key: '',label: 'Tất cả thay đổi' },{ key: 'SELLER_AFFILIATE_CONFIGURATION',label: 'Cấu hình của shop' },{ key: 'ADMIN_AFFILIATE_SUSPENSION',label: 'Kiểm tra của sàn' }];
export function AffiliateProductHistoryModal({ product,onClose }: { product: { id: string; name: string }; onClose: () => void }) {
  const [filters,setFilters] = useState<AffiliateHistoryFilters>({ action: '',search: '',from: '',to: '',page: 1 });
  let path: string | null = null,filterError = '';
  try { path = affiliateHistoryPath(product.id,filters); } catch (failure) { filterError = failure instanceof Error ? failure.message : 'Kiểm tra bộ lọc ngày.'; }
  const state = useVoucherResource(path,readAffiliateHistoryPage);
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}><View style={{ flex: 1,backgroundColor: '#0006',padding: 12,alignItems: 'center',justifyContent: 'center' }}><View accessibilityViewIsModal style={{ width: '100%',maxWidth: 760,maxHeight: '90%',backgroundColor: colors.surface,borderRadius: 12,padding: 16,gap: 12 }}>
    <View style={ui.between}><View style={{ flex: 1,gap: 4 }}><Text style={ui.title}>Lịch sử cấu hình Affiliate</Text><Text style={ui.small}>{product.name}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch sử cấu hình Affiliate" onPress={onClose} style={{ minWidth: 44,minHeight: 44,alignItems: 'center',justifyContent: 'center' }}><X size={22} color={colors.muted} /></Pressable></View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
      <Text style={ui.small}>Thay đổi chỉ áp dụng cho đơn hàng mới. Lịch sử cũ không có trạng thái trước sẽ được ghi rõ, không suy đoán tỷ lệ.</Text>
      <SearchField value={filters.search} onChangeText={search => setFilters(old => ({ ...old,search,page: 1 }))} placeholder="Tìm người thực hiện hoặc lý do" />
      <Chips compact options={actions} value={filters.action} onChange={action => setFilters(old => ({ ...old,action,page: 1 }))} />
      <View style={{ flexDirection: 'row',flexWrap: 'wrap',gap: 10 }}><View style={{ flex: 1,minWidth: 180 }}><Field label="Từ ngày (YYYY-MM-DD)" value={filters.from} onChangeText={from => setFilters(old => ({ ...old,from,page: 1 }))} /></View><View style={{ flex: 1,minWidth: 180 }}><Field label="Đến hết ngày (YYYY-MM-DD)" value={filters.to} onChangeText={to => setFilters(old => ({ ...old,to,page: 1 }))} /></View></View>
      {!!filterError && <Text accessibilityRole="alert" style={ui.error}>{filterError}</Text>}
      {state.loading && <ActivityIndicator accessibilityLabel="Đang tải lịch sử cấu hình" color={colors.primary} />}
      {!!state.error && <><Text accessibilityRole="alert" style={ui.error}>{state.error}</Text><Button compact secondary title="Thử lại" onPress={state.reload} /></>}
      {!filterError && !state.loading && !state.error && !state.data?.items.length && <Text style={ui.small}>Chưa có thay đổi phù hợp với bộ lọc.</Text>}
      {state.data?.items.map(entry => <View key={entry.id} style={{ borderBottomWidth: 1,borderBottomColor: colors.border,paddingVertical: 10,gap: 8 }}>
        <Text style={ui.label}>{entry.action === 'ADMIN_AFFILIATE_SUSPENSION' ? 'Đình chỉ / khôi phục từ sàn' : entry.isBulk ? 'Cấu hình hàng loạt' : 'Cấu hình Affiliate'}</Text>
        <Text style={ui.small}>{entry.actorDisplayName} · {new Date(entry.createdAt).toLocaleString('vi-VN',{ timeZone: 'Asia/Ho_Chi_Minh' })}</Text>
        {entry.action === 'SELLER_AFFILIATE_CONFIGURATION' && <View style={{ gap: 5 }}><Text style={ui.small}>Trước: {affiliateHistoryState(entry.oldEnabled,entry.oldShopCommissionRate)}</Text><Text style={ui.label}>Sau: {affiliateHistoryState(entry.newEnabled,entry.newShopCommissionRate)}</Text><Text style={ui.small}>Phiên bản {entry.oldRevision ?? 'chưa lưu'} → {entry.newRevision ?? 'chưa lưu'}</Text></View>}
        {!!entry.reason && <Text style={ui.small}>Lý do: {entry.reason}</Text>}
      </View>)}
      {(state.data?.totalPages ?? 0) > 1 && <View style={ui.between}><Button compact secondary title="Trước" disabled={filters.page <= 1} onPress={() => setFilters(old => ({ ...old,page: old.page-1 }))} /><Text style={ui.small}>{filters.page}/{state.data?.totalPages}</Text><Button compact secondary title="Sau" disabled={filters.page >= (state.data?.totalPages ?? 1)} onPress={() => setFilters(old => ({ ...old,page: old.page+1 }))} /></View>}
    </ScrollView>
  </View></View></Modal>;
}
