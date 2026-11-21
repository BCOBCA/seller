import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { ProductPicture } from './ui';
import { apiBaseUrl } from '../services/api';
import type { ProductDetail } from '../features/product-detail';
import { colors } from '../theme';

const source = (url: string) => ({ uri: url.startsWith('/') ? `${apiBaseUrl.replace(/\/api\/?$/, '')}${url}` : url });
const THUMBNAIL_SIZE = 52;
const THUMBNAIL_GAP = 8;
export const PRODUCT_GALLERY_WIDTH = 5 * THUMBNAIL_SIZE + 4 * THUMBNAIL_GAP;
export function ProductDetailGallery({ product }: { product: ProductDetail }) {
  const [index, setIndex] = useState(0);
  const images = product.imageUrls.length ? product.imageUrls : product.imageUrl ? [product.imageUrl] : [];
  const current = Math.min(index, Math.max(0, images.length - 1));
  return <View style={{ gap: 10, minWidth: 0 }}>
    <View style={styles.preview}>
      {images.length ? <Image accessibilityLabel={`Ảnh ${current + 1} của ${product.name}`} source={source(images[current])} resizeMode="contain" style={{ width: '100%', height: '100%' }} /> : <ProductPicture art={product.art} size={120} />}
      {!!images.length && <Text style={styles.counter}>{current + 1}/{images.length}</Text>}
      {images.length > 1 && <>
        <Pressable accessibilityRole="button" accessibilityLabel="Ảnh trước" onPress={() => setIndex((current + images.length - 1) % images.length)} style={[styles.arrow, { left: 8 }]}><ChevronLeft size={18} color={colors.text} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Ảnh tiếp theo" onPress={() => setIndex((current + 1) % images.length)} style={[styles.arrow, { right: 8 }]}><ChevronRight size={18} color={colors.text} /></Pressable>
      </>}
    </View>
    {images.length > 1 && <View style={styles.thumbnails}>{images.map((url, i) => <Pressable key={`${url}:${i}`} accessibilityRole="button" accessibilityLabel={`Chọn ảnh ${i + 1}`} accessibilityState={{ selected: current === i }} onPress={() => setIndex(i)} style={[styles.thumbnail, current === i && { borderColor: colors.primary }]}><Image source={source(url)} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></Pressable>)}</View>}
  </View>;
}
const styles = StyleSheet.create({
  preview: { width: '100%', aspectRatio: 1, alignItems: 'center', justifyContent: 'center', position: 'relative', backgroundColor: colors.background, borderRadius: 8, overflow: 'hidden' },
  counter: { position: 'absolute', top: 8, right: 8, backgroundColor: '#20242BCC', color: '#fff', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4, fontSize: 11 },
  arrow: { position: 'absolute', top: '50%', marginTop: -22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFE6', borderRadius: 24 },
  thumbnails: { flexDirection: 'row', flexWrap: 'wrap', gap: THUMBNAIL_GAP },
  thumbnail: { width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE, padding: 3, borderWidth: 2, borderColor: colors.border, borderRadius: 7, overflow: 'hidden' },
});
