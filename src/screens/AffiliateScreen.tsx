import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Check, Handshake, X } from 'lucide-react-native';
import { Button, Card, Chips, EmptyState, Field, Page, ProductPicture, SearchField } from '../components/ui';
import { useSeller } from '../features/store';
import { useVoucherResource } from '../features/use-vouchers';
import { affiliateRate, affiliateStatuses, enrollmentRequest, readAffiliatePage, readAffiliateSummary, type AffiliateOrder, type ManagedAffiliateProduct } from '../features/affiliate';
import { api } from '../services/api';
import { colors, ui } from '../theme';
import { AffiliateProductHistoryModal } from '../components/affiliate/AffiliateProductHistoryModal';

const readProducts = (value: unknown) => readAffiliatePage<ManagedAffiliateProduct>(value);
const readOrders = (value: unknown) => readAffiliatePage<AffiliateOrder>(value);
const readCategories = (value: unknown) => readAffiliatePage<{ id: string; name: string }>(value);
const money = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`;
const percent = (rate: number) => `${(rate*100).toLocaleString('vi-VN')}%`;
const tabs = [{ key: 'products', label: 'Sản phẩm Affiliate' }, { key: 'orders', label: 'Đơn hàng Affiliate' }, { key: 'commissions', label: 'Lịch sử hoa hồng' }];
const statuses = [{ key: '', label: 'Tất cả' }, { key: 'ACTIVE', label: 'Đang tham gia' }, { key: 'DISABLED', label: 'Chưa tham gia' }, { key: 'SUSPENDED', label: 'Đình chỉ' }];

export default function AffiliateScreen() {
  const { shop, user } = useSeller();
  return <AffiliateWorkspace key={`${user?.id}/${shop.id}`} storeId={shop.id} />;
}
function AffiliateWorkspace({ storeId }: { storeId: string }) {
  const [tab,setTab] = useState('products'), [status,setStatus] = useState(''), [search,setSearch] = useState(''), [page,setPage] = useState(1),[categoryId,setCategoryId] = useState(''),[commissionRange,setCommissionRange] = useState('');
  const [selection,setSelection] = useState<string[]>([]), [editing,setEditing] = useState<ManagedAffiliateProduct | 'bulk' | null>(null);
  const [historyProduct,setHistoryProduct] = useState<ManagedAffiliateProduct | null>(null);
  const [rate,setRate] = useState(''), [error,setError] = useState(''), [notice,setNotice] = useState(''), [busy,setBusy] = useState(false);
  const scope = `storeId=${encodeURIComponent(storeId)}`;
  const products = useVoucherResource(storeId && tab === 'products' ? `/seller/affiliate/products?${scope}&search=${encodeURIComponent(search)}&status=${status}${categoryId ? `&categoryId=${categoryId}` : ''}${commissionRange ? `&minCommissionRate=${commissionRange.split('-')[0]}&maxCommissionRate=${commissionRange.split('-')[1]}` : ''}&page=${page}&pageSize=20` : null,readProducts);
  const orders = useVoucherResource(storeId && tab !== 'products' ? `/seller/affiliate/${tab === 'orders' ? 'orders' : 'commissions'}?${scope}&search=${encodeURIComponent(search)}&page=${page}&pageSize=20` : null,readOrders);
  const summary = useVoucherResource(storeId ? `/seller/affiliate/summary?${scope}` : null,readAffiliateSummary);
  const categories = useVoucherResource(storeId ? '/categories?page=1&pageSize=100' : null,readCategories);
  const reload = () => { products.reload(); orders.reload(); summary.reload(); };
  const chooseTab = (value: string) => { setTab(value); setPage(1); setSearch(''); setSelection([]); setError(''); };
  const open = (product: ManagedAffiliateProduct | 'bulk') => { setEditing(product); setRate(product === 'bulk' ? '' : String(product.shopCommissionRate*100 || '')); if (product === 'bulk') { setStatus(''); setPage(1); } setError(''); };
  const save = async (enabled: boolean) => {
    if (!editing || busy) return;
    setError(''); setBusy(true);
    try {
      if (editing === 'bulk') await api.post('/seller/affiliate/products/bulk', enrollmentRequest(selection,enabled,rate));
      else await api.put(`/seller/affiliate/products/${editing.id}`, { enabled, shopCommissionRate: enabled ? affiliateRate(rate) : 0, expectedRevision: editing.revision });
      setEditing(null); setSelection([]); setNotice(enabled ? 'Đã lưu cấu hình Affiliate. Tỷ lệ mới áp dụng cho đơn hàng mới.' : 'Đã ngừng Affiliate cho sản phẩm. Các đơn đã ghi nhận vẫn giữ quyền lợi.'); reload();
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Không lưu được cấu hình Affiliate.'); }
    finally { setBusy(false); }
  };
  const data = tab === 'products' ? products : orders;
  const estimate = typeof editing === 'object' && editing && rate.trim() && Number.isFinite(Number(rate.replace(',','.'))) ? editing.price*Number(rate.replace(',','.'))/100 : null;
  return <Page title="Affiliate sản phẩm" subtitle="Đưa sản phẩm đến nhiều khách hàng hơn. Shop chủ động chọn sản phẩm và hoa hồng." maxWidth={1180} compact action={tab === 'products' ? <Button compact title="Thêm sản phẩm Affiliate" onPress={() => open('bulk')} icon={<Handshake size={16} color={colors.surface} />} /> : undefined}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{[
      ['Sản phẩm tham gia',summary.data?.productCount],['Đơn Affiliate',summary.data?.orderCount],['Doanh số Affiliate',summary.data?.sales,true],['Hoa hồng chờ quyết toán',summary.data?.pendingShopCommission,true],['Đã quyết toán',summary.data?.settledShopCommission,true],
    ].map(([label,value,currency]) => <Card key={String(label)} style={{ flex: 1, minWidth: 150 }}><Text style={ui.small}>{label}</Text><Text style={ui.title}>{typeof value === 'number' ? currency ? money(value) : value.toLocaleString('vi-VN') : '—'}</Text></Card>)}</View>
    {!!summary.error && <Text accessibilityRole="alert" style={ui.error}>{summary.error}</Text>}
    <Chips options={tabs} value={tab} onChange={chooseTab} compact />
    <SearchField value={search} onChangeText={value => { setSearch(value); setPage(1); setSelection([]); }} placeholder={tab === 'products' ? 'Tìm sản phẩm của shop' : 'Tìm đơn hàng hoặc sản phẩm'} />
    {tab === 'products' && <Chips options={statuses} value={status} onChange={value => { setStatus(value); setPage(1); setSelection([]); }} compact />}
    {tab === 'products' && <Chips options={[{ key: '',label: 'Mọi tỷ lệ hoa hồng' },{ key: '0-0.05',label: 'Đến 5%' },{ key: '0.05-0.10',label: '5% – 10%' },{ key: '0.10-0.15',label: '10% – 15%' },{ key: '0.15-0.25',label: '15% – 25%' }]} value={commissionRange} onChange={value => { setCommissionRange(value); setPage(1); setSelection([]); }} compact />}
    {tab === 'products' && !!categories.data?.items.length && <Chips options={[{ key: '',label: 'Tất cả danh mục' },...categories.data.items.map(c => ({ key: c.id,label: c.name }))]} value={categoryId} onChange={value => { setCategoryId(value); setPage(1); setSelection([]); }} compact />}
    {!!notice && <Text accessibilityLiveRegion="polite" style={[ui.small,{ color: colors.green }]}>{notice}</Text>}
    {!!selection.length && <View style={ui.between}><Text style={ui.small}>Đã chọn {selection.length} sản phẩm</Text><Button compact secondary title="Cấu hình hàng loạt" onPress={() => open('bulk')} /></View>}
    {data.loading && <ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải Affiliate" />}
    {!!data.error && <><Text accessibilityRole="alert" style={ui.error}>{data.error}</Text><Button title="Thử lại" secondary onPress={reload} /></>}
    {!data.loading && !data.error && !data.data?.items.length && <EmptyState title={tab === 'products' ? 'Chưa có sản phẩm phù hợp' : 'Chưa có giao dịch Affiliate'} message={tab === 'products' ? 'Chọn “Tất cả” để xem và bật Affiliate cho sản phẩm của shop.' : 'Đơn hàng và hoa hồng sẽ xuất hiện sau khi khách mua qua liên kết hợp lệ.'} />}
    {tab === 'products' ? products.data?.items.map(product => <Card key={product.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable accessibilityRole="checkbox" accessibilityLabel={`Chọn ${product.name}`} accessibilityState={{ checked: selection.includes(product.id), disabled: product.suspended }} disabled={product.suspended} onPress={() => setSelection(old => old.includes(product.id) ? old.filter(id => id !== product.id) : [...old,product.id])} style={{ width: 24, height: 24, borderWidth: 1, borderColor: colors.border, borderRadius: 4, alignItems: 'center', justifyContent: 'center' }}>{selection.includes(product.id) && <Check size={18} color={colors.primary} />}</Pressable>
        <ProductPicture art="gift" imageUrl={product.imageUrl} size={56} />
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text style={ui.label}>{product.name}</Text><Text style={ui.small}>{product.categoryName} · {money(product.price)}</Text><Text style={[ui.small,{ color: product.suspended ? colors.primary : colors.muted }]}>{product.suspended ? `Đình chỉ: ${product.suspensionReason}` : product.enabled ? 'Đang tham gia Affiliate' : 'Chưa tham gia Affiliate'}</Text></View>
        <View style={{ gap: 8 }}><Button compact secondary title="Cấu hình" disabled={product.suspended} onPress={() => open(product)} /><Button compact secondary title="Lịch sử cấu hình" onPress={() => setHistoryProduct(product)} /></View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><Text style={ui.small}>Shop: {percent(product.shopCommissionRate)}</Text><Text style={ui.small}>Sàn tài trợ: {percent(product.platformCommissionRate)}</Text><Text style={[ui.label,{ color: colors.primaryInk }]}>Tổng: {percent(product.commissionRate)}</Text><Text style={ui.small}>{product.orderCount} đơn · Chi phí shop {money(product.shopCommissionAmount)}</Text></View>
    </Card>) : orders.data?.items.map(order => <Card key={order.id}>
      <View style={ui.between}><Text style={ui.label}>{order.orderCode}</Text><Text style={ui.small}>{affiliateStatuses[order.status] ?? order.status}</Text></View><Text style={ui.label}>{order.productName} × {order.quantity}</Text><Text style={ui.small}>Giá trị hợp lệ: {money(order.baseAmount)} · Tỷ lệ shop: {percent(order.shopCommissionRate)}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}><Text style={ui.label}>Shop chịu: {money(order.shopCommissionAmount)}</Text><Text style={ui.small}>Sàn tài trợ: {money(order.platformCommissionAmount)}</Text></View>
      <Text style={ui.small}>{new Date(order.createdAt).toLocaleString('vi-VN')}{order.expectedSettlementAt ? ` · Dự kiến quyết toán ${new Date(order.expectedSettlementAt).toLocaleDateString('vi-VN')}` : ''}</Text>
      {order.reversedShopAmount+order.reversedPlatformAmount > 0 && <Text style={ui.small}>Điều chỉnh shop: {money(order.reversedShopAmount)} · Sàn: {money(order.reversedPlatformAmount)}</Text>}
    </Card>)}
    {(data.data?.totalPages ?? 0) > 1 && <View style={ui.between}><Button compact secondary title="Trước" disabled={page <= 1} onPress={() => { setPage(p => p-1); setSelection([]); }} /><Text style={ui.small}>{page}/{data.data?.totalPages}</Text><Button compact secondary title="Sau" disabled={page >= (data.data?.totalPages ?? 1)} onPress={() => { setPage(p => p+1); setSelection([]); }} /></View>}
    {!!historyProduct && <AffiliateProductHistoryModal key={historyProduct.id} product={historyProduct} onClose={() => setHistoryProduct(null)} />}
    <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => { if (!busy) setEditing(null); }}><View style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center', alignItems: 'center', padding: 16 }}><View accessibilityViewIsModal style={{ width: '100%', maxWidth: 520, maxHeight: '90%', borderRadius: 12, backgroundColor: colors.surface, padding: 20, gap: 16 }}><View style={ui.between}><Text style={ui.title}>Cấu hình Affiliate</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng cấu hình Affiliate" disabled={busy} onPress={() => setEditing(null)}><X size={22} color={colors.muted} /></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16 }}>
      {editing === 'bulk' && <><SearchField value={search} onChangeText={value => { setSearch(value); setPage(1); }} placeholder="Tìm sản phẩm để thêm Affiliate" />{!!categories.data?.items.length && <Chips options={[{ key: '',label: 'Tất cả danh mục' },...categories.data.items.map(c => ({ key: c.id,label: c.name }))]} value={categoryId} onChange={value => { setCategoryId(value); setPage(1); }} compact />}{products.loading && <ActivityIndicator color={colors.primary} />}{products.data?.items.map(product => <Pressable key={product.id} accessibilityRole="checkbox" accessibilityLabel={`Thêm ${product.name}`} accessibilityState={{ checked: selection.includes(product.id),disabled: product.suspended }} disabled={product.suspended} onPress={() => setSelection(old => old.includes(product.id) ? old.filter(id => id !== product.id) : [...old,product.id])} style={{ flexDirection: 'row',alignItems: 'center',gap: 10,minHeight: 44 }}><View style={{ width: 22,height: 22,borderWidth: 1,borderColor: colors.border,alignItems: 'center',justifyContent: 'center' }}>{selection.includes(product.id) && <Check size={16} color={colors.primary} />}</View><Text style={[ui.small,{ flex: 1 }]}>{product.name} · {money(product.price)}{product.suspended ? ' · Đang đình chỉ' : ''}</Text></Pressable>)}{(products.data?.totalPages ?? 0) > 1 && <View style={ui.between}><Button compact secondary title="Trước" disabled={page === 1} onPress={() => setPage(p => p-1)} /><Text style={ui.small}>{page}/{products.data?.totalPages}</Text><Button compact secondary title="Sau" disabled={page >= (products.data?.totalPages ?? 1)} onPress={() => setPage(p => p+1)} /></View>}</>}
      <Text style={ui.label}>{editing === 'bulk' ? `${selection.length} sản phẩm đã chọn` : editing?.name}</Text><Field label="Hoa hồng shop (%)" hint="Lớn hơn 0% và tối đa 15%. Sàn tài trợ là khoản riêng, không trừ thêm vào tiền shop." value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
      {estimate !== null && <Text style={ui.small}>Hoa hồng shop ước tính: {money(estimate)} / sản phẩm. Giá trị cuối cùng tính trên hàng hóa hợp lệ sau giảm giá của shop.</Text>}
      {estimate !== null && typeof editing === 'object' && editing && <Text style={ui.small}>Shop dự kiến thực nhận: {money(Math.max(0,editing.price*(1-editing.platformFeeRate)-estimate))} sau phí sàn {percent(editing.platformFeeRate)} và hoa hồng shop; chưa gồm voucher và khoản điều chỉnh khác.</Text>}
      <Text style={ui.small}>Không cần nạp tiền trước. Hoa hồng chỉ được khấu trừ khi đơn hàng đủ điều kiện quyết toán; đơn đã ghi nhận giữ nguyên tỷ lệ.</Text>
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}<Button title={busy ? 'Đang lưu…' : 'Xác nhận tham gia Affiliate'} disabled={busy} onPress={() => void save(true)} />{editing && (editing === 'bulk' || editing.enabled) && <Button secondary title="Ngừng Affiliate" disabled={busy} onPress={() => void save(false)} />}
    </ScrollView></View></View></Modal>
  </Page>;
}
