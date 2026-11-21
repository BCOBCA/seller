import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Chips, EmptyState, Field, Page, ProductPicture } from '../components/ui';
import { productInput } from '../features/model';
import type { Product, ProductArt } from '../features/model';
import { useSeller } from '../features/store';
import { sectionHeading, colors, money, ui } from '../theme';

const categories = [{ key: 'Đồ uống', label: 'Đồ uống' }, { key: 'Thời trang', label: 'Thời trang' }, { key: 'Quà tặng', label: 'Quà tặng' }];
const artOptions: { key: ProductArt; label: string }[] = [{ key: 'tea', label: 'Trà' }, { key: 'coffee', label: 'Cà phê' }, { key: 'shirt', label: 'Áo' }, { key: 'gift', label: 'Quà' }];

export default function ProductFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { products, canWrite } = useSeller();
  const router = useRouter();
  const product = products.find(item => item.id === id);
  if (id !== 'new' && !product) return <Page title="Sản phẩm" back><EmptyState title="Không tìm thấy sản phẩm" message="Sản phẩm không thuộc cửa hàng đang chọn."><Button title="Về danh sách sản phẩm" onPress={() => router.replace('/products')} /></EmptyState></Page>;
  if (!canWrite) return <Page title="Chi tiết sản phẩm" back>{product ? <Card><ProductPicture art={product.art} imageUrl={product.imageUrl} size={120} /><Text style={ui.title}>{product.name}</Text><Text style={[ui.title, { color: colors.primaryInk }]}>{money(product.price)}</Text><Text style={ui.body}>Danh mục: {product.category}</Text><Text style={ui.body}>Tồn kho khả dụng: {product.stock}</Text><Text style={ui.body}>Trạng thái: {!product.active ? 'Tạm ẩn' : product.stock === 0 ? 'Hết hàng' : 'Đang bán'}</Text><Text style={ui.small}>Thông tin được tải từ cửa hàng. Tính năng cập nhật sẽ được bổ sung sau.</Text></Card> : <EmptyState title="Chưa hỗ trợ thêm sản phẩm" message="Hiện tại ứng dụng hỗ trợ xem dữ liệu cửa hàng." />}</Page>;
  return <ProductForm key={id} product={product} />;
}

function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const { saveProduct } = useSeller();
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [stock, setStock] = useState(product ? String(product.stock) : '');
  const [category, setCategory] = useState(product?.category ?? 'Đồ uống');
  const [art, setArt] = useState<ProductArt>(product?.art ?? 'tea');
  const [active, setActive] = useState(product?.active ?? true);
  const [error, setError] = useState('');
  const save = () => {
    try {
      const input = productInput({ name, price, stock });
      saveProduct({ ...input, id: product?.id ?? `SP${Date.now()}${Math.random().toString(36).slice(2, 6)}`, category, art, active });
      router.replace('/products');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể lưu sản phẩm.'); }
  };
  return <Page title={product ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm'} subtitle={product ? product.id : 'Sản phẩm mới cho gian hàng của bạn'} back>
    <Card><View style={ui.row}><ProductPicture art={art} size={76} /><View style={{ flex: 1, gap: 4 }}><Text style={ui.label}>Hình minh họa sản phẩm</Text><Text style={ui.small}>Chọn biểu tượng cho bản demo. Chưa hỗ trợ tải ảnh thật.</Text></View></View><Chips options={artOptions} value={art} onChange={setArt} /></Card>
    <Card><Text {...sectionHeading} style={ui.title}>Thông tin cơ bản</Text>
      <Field label="Tên sản phẩm" placeholder="Ví dụ: Trà sen Tây Hồ · Hộp 100g" value={name} onChangeText={setName} maxLength={120} />
      <Field label="Giá bán (VNĐ)" placeholder="185000" value={price} onChangeText={setPrice} keyboardType="number-pad" hint="Nhập số nguyên dương, không nhập dấu chấm hoặc dấu phẩy." />
      <Field label="Tồn kho" placeholder="0" value={stock} onChangeText={setStock} keyboardType="number-pad" hint="Số lượng có thể bán. Nhập 0 nếu đã hết hàng." />
      <Text style={ui.label}>Danh mục</Text><Chips options={categories} value={category} onChange={setCategory} />
    </Card>
    <Card><View style={ui.between}><View style={{ flex: 1, gap: 4 }}><Text style={ui.label}>Hiển thị sản phẩm</Text><Text style={ui.small}>Tắt để chuyển sản phẩm sang tạm ẩn.</Text></View><Switch accessibilityLabel="Hiển thị sản phẩm" value={active} onValueChange={setActive} trackColor={{ false: colors.border, true: '#F1ABA8' }} thumbColor={active ? colors.primary : '#FFFFFF'} /></View></Card>
    {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={ui.error}>{error}</Text>}
    <Button title={product ? 'Lưu thay đổi' : 'Tạo sản phẩm'} onPress={save} />
    <Button title="Hủy chỉnh sửa" secondary onPress={() => router.canGoBack() ? router.back() : router.replace('/products')} />
  </Page>;
}
