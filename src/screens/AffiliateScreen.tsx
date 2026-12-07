import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Check, Grid2X2, X } from 'lucide-react-native';
import { Button, Field, Page, SearchField } from '../components/ui';
import { useSeller } from '../features/store';
import { useVoucherResource } from '../features/use-vouchers';
import { affiliateProductsPath, affiliateRate, enrollmentRequest, readAffiliatePage, type AffiliateProductFilters, type ManagedAffiliateProduct } from '../features/affiliate';
import { api } from '../services/api';
import { colors, ui } from '../theme';
import { AffiliateSelect } from '../components/affiliate/AffiliateBrowserControls';
import { AffiliateProductBrowser } from '../components/affiliate/AffiliateProductBrowser';
import { AffiliateWorkspaceHeader } from '../components/affiliate/AffiliateWorkspaceHeader';

const readProducts = (value: unknown) => readAffiliatePage<ManagedAffiliateProduct>(value);

const readCategories = (value: unknown) => readAffiliatePage<{ id: string; name: string }>(value);
const money = (amount: number) => `${amount.toLocaleString('vi-VN')}đ`;
const percent = (rate: number) => `${(rate*100).toLocaleString('vi-VN')}%`;


export default function AffiliateScreen() {
  const { shop, user } = useSeller();
  return <AffiliateWorkspace key={`${user?.id}/${shop.id}`} storeId={shop.id} />;
}
function AffiliateWorkspace({ storeId }: { storeId: string }) {
  const [status,setStatus] = useState(''), [search,setSearch] = useState(''), [page,setPage] = useState(1),[categoryId,setCategoryId] = useState(''),[commissionRange,setCommissionRange] = useState('');
  const [selection,setSelection] = useState<string[]>([]), [editing,setEditing] = useState<ManagedAffiliateProduct | 'bulk' | null>(null);
  const [sort, setSort] = useState('newest');
  const [rate,setRate] = useState(''), [error,setError] = useState(''), [notice,setNotice] = useState(''), [busy,setBusy] = useState(false);
  const filters: AffiliateProductFilters = { search, status, categoryId, commissionRange, sort };
  const products = useVoucherResource(storeId ? affiliateProductsPath(storeId, filters, page) : null, readProducts);
  const categories = useVoucherResource(storeId ? '/categories?page=1&pageSize=100' : null,readCategories);
  const reload = () => { products.reload(); };
  const open = (product: ManagedAffiliateProduct | 'bulk') => { setEditing(product); setRate(product === 'bulk' ? '' : String(product.shopCommissionRate*100 || '')); if (product === 'bulk') { setStatus(''); setSearch(''); setCategoryId(''); setCommissionRange(''); setPage(1); } setError(''); };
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
  const estimate = typeof editing === 'object' && editing && rate.trim() && Number.isFinite(Number(rate.replace(',','.'))) ? editing.price*Number(rate.replace(',','.'))/100 : null;
  const updateFilters = (update: Partial<AffiliateProductFilters>) => {
    if (update.search !== undefined) setSearch(update.search);
    if (update.status !== undefined) setStatus(update.status);
    if (update.categoryId !== undefined) setCategoryId(update.categoryId);
    if (update.commissionRange !== undefined) setCommissionRange(update.commissionRange);
    if (update.sort !== undefined) setSort(update.sort);
    setPage(1); setSelection([]);
  };
  return <Page title="Affiliate sản phẩm" showHeader={false} maxWidth={1280} compact backgroundColor="#FFFCFC">
    <AffiliateWorkspaceHeader onAdd={() => open('bulk')} />
    {!!notice && <Text accessibilityLiveRegion="polite" style={[ui.small, { color: colors.green }]}>{notice}</Text>}
    <AffiliateProductBrowser products={products.data?.items ?? []} loading={products.loading} error={products.error} filters={filters} categories={categories.data?.items ?? []}
      page={page} totalItems={products.data?.totalItems ?? 0} totalPages={products.data?.totalPages ?? 0} selected={selection} onFilter={updateFilters}
      onPage={value => { setPage(value); setSelection([]); }} onSelection={setSelection} onEdit={open} onBulk={() => open('bulk')} onRetry={reload} />
    <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => { if (!busy) setEditing(null); }}><View style={{ flex: 1, backgroundColor: '#0006', justifyContent: 'center', alignItems: 'center', padding: 12 }}><View accessibilityViewIsModal style={{ width: '100%', maxWidth: 520, maxHeight: '90%', borderRadius: 12, backgroundColor: colors.surface, padding: 16, gap: 12 }}><View style={ui.between}><Text style={ui.title}>Cấu hình Affiliate</Text><Pressable accessibilityRole="button" accessibilityLabel="Đóng cấu hình Affiliate" disabled={busy} onPress={() => setEditing(null)}><X size={22} color={colors.muted} /></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
      {editing === 'bulk' && <><View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 8 }}><View style={{ flex: 1, minWidth: 0 }}><SearchField value={search} onChangeText={value => { setSearch(value); setPage(1); }} placeholder="Tìm sản phẩm để thêm Affiliate" /></View><View style={{ maxWidth: '45%', justifyContent: 'center' }}><AffiliateSelect label="Danh mục thêm Affiliate" Icon={Grid2X2} options={[{ key: '', label: 'Tất cả danh mục' },...(categories.data?.items ?? []).map(c => ({ key: c.id, label: c.name }))]} value={categoryId} onChange={value => { setCategoryId(value); setPage(1); }} /></View></View>{products.loading && <ActivityIndicator color={colors.primary} />}{products.data?.items.map(product => <Pressable key={product.id} accessibilityRole="checkbox" accessibilityLabel={`Thêm ${product.name}`} accessibilityState={{ checked: selection.includes(product.id),disabled: product.suspended }} disabled={product.suspended} onPress={() => setSelection(old => old.includes(product.id) ? old.filter(id => id !== product.id) : [...old,product.id])} style={{ flexDirection: 'row',alignItems: 'center',gap: 8,minHeight: 44 }}><View style={{ width: 22,height: 22,borderWidth: 1,borderColor: colors.border,alignItems: 'center',justifyContent: 'center' }}>{selection.includes(product.id) && <Check size={16} color={colors.primary} />}</View><Text style={[ui.small,{ flex: 1 }]}>{product.name} · {money(product.price)}{product.suspended ? ' · Đang đình chỉ' : ''}</Text></Pressable>)}{(products.data?.totalPages ?? 0) > 1 && <View style={ui.between}><Button compact secondary title="Trước" disabled={page === 1} onPress={() => setPage(p => p-1)} /><Text style={ui.small}>{page}/{products.data?.totalPages}</Text><Button compact secondary title="Sau" disabled={page >= (products.data?.totalPages ?? 1)} onPress={() => setPage(p => p+1)} /></View>}</>}
      <Text style={ui.label}>{editing === 'bulk' ? `${selection.length} sản phẩm đã chọn` : editing?.name}</Text><Field label="Hoa hồng shop (%)" hint="Lớn hơn 0% và tối đa 15%. Sàn tài trợ là khoản riêng, không trừ thêm vào tiền shop." value={rate} onChangeText={setRate} keyboardType="decimal-pad" />
      {estimate !== null && <Text style={ui.small}>Hoa hồng shop ước tính: {money(estimate)} / sản phẩm. Giá trị cuối cùng tính trên hàng hóa hợp lệ sau giảm giá của shop.</Text>}
      {estimate !== null && typeof editing === 'object' && editing && <Text style={ui.small}>Shop dự kiến thực nhận: {money(Math.max(0,editing.price*(1-editing.platformFeeRate)-estimate))} sau phí sàn {percent(editing.platformFeeRate)} và hoa hồng shop; chưa gồm voucher và khoản điều chỉnh khác.</Text>}
      <Text style={ui.small}>Không cần nạp tiền trước. Hoa hồng chỉ được khấu trừ khi đơn hàng đủ điều kiện quyết toán; đơn đã ghi nhận giữ nguyên tỷ lệ.</Text>
      {!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}<Button title={busy ? 'Đang lưu…' : 'Xác nhận tham gia Affiliate'} disabled={busy} onPress={() => void save(true)} />{editing && (editing === 'bulk' || editing.enabled) && <Button secondary title="Ngừng Affiliate" disabled={busy} onPress={() => void save(false)} />}
    </ScrollView></View></View></Modal>
  </Page>;
}
