import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { ArrowDownUp, Check, CircleCheck, Grid2X2, Pencil, Search, X, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react-native';
import { Button, EmptyState, ProductPicture } from '../ui';
import { AffiliateFilterPanel, AffiliateSelect } from './AffiliateBrowserControls';
import type { AffiliateProductFilters, ManagedAffiliateProduct } from '../../features/affiliate';
import { colors, money } from '../../theme';

type Props = {
  products: ManagedAffiliateProduct[]; loading: boolean; error?: string; filters: AffiliateProductFilters; categories: { id: string; name: string }[];
  page: number; totalItems: number; totalPages: number; selected: string[];
  onFilter: (value: Partial<AffiliateProductFilters>) => void; onPage: (page: number) => void; onSelection: (ids: string[]) => void;
  onEdit: (product: ManagedAffiliateProduct) => void; onBulk: () => void; onRetry: () => void;
};
const columns = [{ label: 'Sản phẩm', flex: 2.4 }, { label: 'Giá bán', flex: .9 }, { label: 'Hoa hồng CTV', flex: 1 }, { label: 'Trạng thái', flex: 1.2 }, { label: 'Thao tác', flex: 1 }];
const sortOptions = [{ key: 'newest', label: 'Mới nhất' }, { key: 'name', label: 'Tên A – Z' }, { key: 'price-asc', label: 'Giá tăng dần' }, { key: 'price-desc', label: 'Giá giảm dần' }];
const percent = (value: number) => `${(value * 100).toLocaleString('vi-VN')}%`;
function Selection({ checked, disabled, label, onPress }: { checked: boolean; disabled?: boolean; label: string; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} aria-checked={checked} aria-disabled={disabled} disabled={disabled} onPress={onPress} style={[s.checkTarget, disabled && { opacity: .4 }]}><View style={[s.checkbox, checked && s.checkboxSelected]}>{checked && <Check size={12} strokeWidth={3} color="#FFF" />}</View></Pressable>;
}
export function AffiliateProductBrowser(p: Props) {
  const { width } = useWindowDimensions(); const desktop = width >= 1000;
  const eligible = p.products.filter(product => !product.suspended);
  const allChecked = eligible.length > 0 && eligible.every(product => p.selected.includes(product.id));
  const visiblePages = desktop ? 5 : 3;
  const start = Math.max(1, Math.min(p.page - Math.floor(visiblePages / 2), p.totalPages - visiblePages + 1));
  return <View style={[s.layout, !desktop && { flexDirection: 'column' }]}>
    <AffiliateFilterPanel filters={p.filters} onChange={p.onFilter} compact={!desktop} />
    <View style={s.main}>
      <View style={s.toolbar}><View style={s.search}><Search size={17} color={colors.muted} aria-hidden /><TextInput accessibilityLabel="Tìm sản phẩm Affiliate của shop" placeholder="Tìm sản phẩm của shop..." placeholderTextColor="#8A8D9B" value={p.filters.search} onChangeText={search => p.onFilter({ search })} style={s.searchInput} />{!!p.filters.search && <Pressable accessibilityRole="button" accessibilityLabel="Xóa tìm kiếm" onPress={() => p.onFilter({ search: '' })} style={s.clear}><X size={14} color={colors.muted} /></Pressable>}</View>
        <View style={s.toolbarSelects}><AffiliateSelect label="Danh mục" Icon={Grid2X2} value={p.filters.categoryId} options={[{ key: '', label: 'Tất cả danh mục' }, ...p.categories.map(category => ({ key: category.id, label: category.name }))]} onChange={categoryId => p.onFilter({ categoryId })} /><AffiliateSelect label="Sắp xếp" Icon={ArrowDownUp} value={p.filters.sort} options={sortOptions} onChange={sort => p.onFilter({ sort })} /></View>
      </View>
      {!!p.selected.length && <View style={s.bulk}><Text style={s.text}>Đã chọn {p.selected.length} sản phẩm</Text><Button compact secondary title="Cấu hình hàng loạt" onPress={p.onBulk} /><Pressable accessibilityRole="button" onPress={() => p.onSelection([])} style={s.clearSelection}><Text style={s.small}>Bỏ chọn</Text></Pressable></View>}
      {p.loading ? <View style={s.state}><ActivityIndicator color={colors.primary} accessibilityLabel="Đang tải sản phẩm Affiliate" /></View> : p.error ? <View style={s.state}><Text accessibilityRole="alert" style={{ color: colors.primaryInk }}>{p.error}</Text><Button compact secondary title="Thử lại" onPress={p.onRetry} /></View> : <>
        <View role={desktop ? 'table' : undefined} accessibilityLabel="Sản phẩm Affiliate của shop" style={s.table}>
          {desktop && <View role="row" style={s.tableHeader}><Selection label="Chọn tất cả sản phẩm trên trang" checked={allChecked} disabled={!eligible.length} onPress={() => p.onSelection(allChecked ? [] : eligible.map(product => product.id))} />{columns.map(column => <Text role="columnheader" key={column.label} style={[s.column, { flex: column.flex }]}>{column.label}</Text>)}</View>}
          {!p.products.length && <EmptyState title="Chưa có sản phẩm phù hợp" message="Thay đổi bộ lọc hoặc chọn Thêm sản phẩm Affiliate để bắt đầu." />}
          {p.products.map(product => {
            const status = product.suspended ? 'Đình chỉ' : product.enabled ? 'Đang tham gia' : 'Chưa tham gia';
            const cells = [
              <View key="product" style={s.product}><ProductPicture art="gift" imageUrl={product.imageUrl} size={desktop ? 56 : 52} /><View style={{ flex: 1, minWidth: 0, gap: 4 }}><Text numberOfLines={2} style={s.productName}>{product.name}</Text><Text style={s.small}>{product.categoryName}</Text></View></View>,
              <Text key="price" style={s.price}>{money(product.price)}</Text>,
              <View key="rate" style={{ gap: 5, alignItems: 'flex-start' }}><View style={s.rate}><Text style={s.rateText}>{percent(product.commissionRate)}</Text></View>{product.platformCommissionRate > 0 && <Text style={s.small}>Shop {percent(product.shopCommissionRate)} + sàn {percent(product.platformCommissionRate)}</Text>}</View>,
              <View key="status" style={[s.status, product.suspended ? s.suspended : product.enabled ? s.active : s.inactive]}>{product.enabled && !product.suspended && <CircleCheck size={12} color="#19823D" aria-hidden />}<Text style={[s.statusText, { color: product.suspended ? '#B43A35' : product.enabled ? '#19823D' : '#777D89' }]}>{status}</Text></View>,
              <View key="actions" style={s.rowActions}><Pressable accessibilityRole="button" accessibilityLabel={`Cấu hình Affiliate cho ${product.name}`} disabled={product.suspended} onPress={() => p.onEdit(product)} style={[s.iconButton, product.suspended && { opacity: .35 }]}><Pencil size={17} color={colors.text} /></Pressable></View>,
            ];
            return <View role={desktop ? 'row' : undefined} key={product.id} style={[s.tableRow, !desktop && s.mobileRow]}><Selection checked={p.selected.includes(product.id)} disabled={product.suspended} label={`Chọn ${product.name}`} onPress={() => p.onSelection(p.selected.includes(product.id) ? p.selected.filter(id => id !== product.id) : [...p.selected, product.id])} />{cells.map((cell, index) => <View role={desktop ? 'cell' : undefined} key={columns[index].label} style={desktop ? [s.cell, { flex: columns[index].flex }] : [s.mobileCell, index === 0 && { flexBasis: '75%' }, index === 4 && { flexBasis: '100%' }]}>{!desktop && index > 0 && index < 4 && <Text style={s.small}>{columns[index].label}</Text>}{cell}</View>)}</View>;
          })}
        </View>
        <View style={s.footer}><Text style={s.small}>{p.totalItems ? `Hiển thị ${(p.page - 1) * 20 + 1} – ${Math.min(p.page * 20, p.totalItems)} trên ${p.totalItems} sản phẩm` : '0 sản phẩm'}</Text>{p.totalPages > 0 && <View style={s.pageButtons}>
          <Pressable accessibilityRole="button" accessibilityLabel="Trang đầu" disabled={p.page <= 1} onPress={() => p.onPage(1)} style={[s.pageButton, p.page <= 1 && s.disabled]}><ChevronsLeft size={16} color={colors.muted} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Trang trước" disabled={p.page <= 1} onPress={() => p.onPage(p.page - 1)} style={[s.pageButton, p.page <= 1 && s.disabled]}><ChevronLeft size={16} color={colors.muted} /></Pressable>
          {Array.from({ length: Math.min(visiblePages, p.totalPages) }, (_, i) => start + i).map(page => <Pressable key={page} accessibilityRole="button" accessibilityLabel={`Trang ${page}`} aria-current={p.page === page ? 'page' : undefined} onPress={() => p.onPage(page)} style={[s.pageButton, p.page === page && s.currentPage]}><Text style={{ color: p.page === page ? '#FFF' : colors.text, fontWeight: '700', fontSize: 12 }}>{page}</Text></Pressable>)}
          <Pressable accessibilityRole="button" accessibilityLabel="Trang tiếp theo" disabled={p.page >= p.totalPages} onPress={() => p.onPage(p.page + 1)} style={[s.pageButton, p.page >= p.totalPages && s.disabled]}><ChevronRight size={16} color={colors.muted} /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Trang cuối" disabled={p.page >= p.totalPages} onPress={() => p.onPage(p.totalPages)} style={[s.pageButton, p.page >= p.totalPages && s.disabled]}><ChevronsRight size={16} color={colors.muted} /></Pressable>
        </View>}</View>
      </>}
    </View>
  </View>;
}
const s = StyleSheet.create({
  layout: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 }, main: { flex: 1, minWidth: 0, gap: 12, width: '100%' }, toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }, toolbarSelects: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' }, search: { flex: 1, minWidth: 200, maxWidth: 430, minHeight: 38, paddingHorizontal: 10, gap: 8, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#E6E8EF', borderRadius: 12, backgroundColor: '#FFF' }, searchInput: { flex: 1, minWidth: 0, height: 38, fontSize: 12, color: colors.text }, clear: { minWidth: 26, minHeight: 32, justifyContent: 'center', alignItems: 'center' },
  table: { borderWidth: 1, borderColor: '#E9EBF1', borderRadius: 13, overflow: 'hidden', backgroundColor: '#FFF' }, tableHeader: { minHeight: 38, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F4F5F8' }, column: { minWidth: 0, paddingHorizontal: 8, fontSize: 11, color: '#353A46', fontWeight: '700' }, tableRow: { minHeight: 86, paddingHorizontal: 8, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EDEFF4', gap: 0 }, cell: { minWidth: 0, paddingHorizontal: 8 }, product: { flexDirection: 'row', alignItems: 'center', gap: 10 }, productName: { color: colors.text, fontSize: 12, fontWeight: '600', lineHeight: 17 }, small: { color: colors.muted, fontSize: 11, lineHeight: 17 }, text: { color: colors.text, fontSize: 13, lineHeight: 19 }, price: { fontSize: 13, fontWeight: '700', color: colors.text },
  checkTarget: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, checkbox: { width: 16, height: 16, borderRadius: 4, borderWidth: 1, borderColor: '#D5D9E3', backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' }, checkboxSelected: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction }, rate: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 14, backgroundColor: '#FFE8E8' }, rateText: { color: colors.primaryInk, fontSize: 12, fontWeight: '700' }, status: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 6, borderRadius: 15 }, active: { backgroundColor: '#EAF8E8' }, inactive: { backgroundColor: '#F1F3F7' }, suspended: { backgroundColor: '#FFF0EA' }, statusText: { fontSize: 10, fontWeight: '600', flexShrink: 1 },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 6 }, iconButton: { width: 34, height: 34, borderRadius: 10, borderWidth: 1, borderColor: '#E9EBF1', backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center' }, footer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, pageButtons: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' }, pageButton: { width: 34, height: 34, borderWidth: 1, borderColor: '#E9EBF1', borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }, currentPage: { backgroundColor: colors.primaryAction, borderColor: colors.primaryAction }, disabled: { opacity: .35 }, state: { minHeight: 126, alignItems: 'center', justifyContent: 'center', gap: 10 }, bulk: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', backgroundColor: '#FFF4F1', borderRadius: 10, padding: 8 }, clearSelection: { padding: 8 },
  mobileRow: { flexWrap: 'wrap', padding: 10, gap: 10, alignItems: 'flex-start' }, mobileCell: { flexBasis: '40%', flexGrow: 1, gap: 6, minWidth: 0 },
});
