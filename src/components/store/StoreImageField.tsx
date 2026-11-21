import React, { useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ImagePlus, Upload } from 'lucide-react-native';
import { Field } from '../ui';
import { api } from '../../services/api';
import { colors, ui } from '../../theme';
import { safeProfileUrl } from '../../features/store-profile';

export function StoreImageField({ label, value, onChange, editable, cover = false, fit = 'cover', showUrl = true, showFrame = true, error, onBusyChange }: {
  label: string; value: string; onChange: (value: string) => void; editable: boolean; cover?: boolean; fit?: 'cover' | 'contain'; showUrl?: boolean; showFrame?: boolean; error?: string; onBusyChange: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const canPreview = !!value && safeProfileUrl(value);
  const upload = async (file?: File) => {
    if (!file || uploading) return;
    setUploading(true); onBusyChange(true); setUploadError('');
    try { onChange(await api.uploadStoreImage(file)); }
    catch (reason) { setUploadError(reason instanceof Error ? reason.message : 'Không thể tải ảnh.'); }
    finally { setUploading(false); onBusyChange(false); if (input.current) input.current.value = ''; }
  };
  return <View style={styles.field}>
    <Text style={ui.label}>{label}</Text>
    <View style={[styles.preview, cover && styles.cover, !showFrame && styles.unframed]}>{canPreview ? <Image accessibilityLabel={label} source={{ uri: value }} resizeMode={fit} style={styles.image} /> : <><ImagePlus size={26} strokeWidth={1.5} color={colors.muted} /><Text style={ui.small}>Chưa có {label.toLowerCase()}</Text></>}</View>
    {editable && <>
      {Platform.OS === 'web' && <><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} aria-label={`Chọn ${label.toLowerCase()}`} onChange={event => void upload(event.target.files?.[0])} /><Pressable accessibilityRole="button" accessibilityLabel={`Tải lên ${label.toLowerCase()}`} accessibilityState={{ disabled: uploading }} disabled={uploading} onPress={() => input.current?.click()} style={({ pressed }) => [styles.upload, { opacity: pressed || uploading ? .6 : 1 }]}><Upload size={15} color={colors.primaryInk} /><Text style={styles.uploadText}>{uploading ? 'Đang tải ảnh…' : 'Tải ảnh lên'}</Text></Pressable></>}
      {showUrl ? <Field label={`Đường dẫn ${label.toLowerCase()}`} value={value} onChangeText={onChange} editable={!uploading} autoCapitalize="none" autoCorrect={false} placeholder="https://…" maxLength={2000} hint="JPEG, PNG hoặc WebP · Tối đa 5 MB" /> : <Text style={ui.small}>JPEG, PNG hoặc WebP · Tối đa 5 MB</Text>}
    </>}
    {!!(error || uploadError) && <Text accessibilityRole="alert" style={ui.error}>{error || uploadError}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  unframed: { borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent' },
  field: { flex: 1, gap: 10 }, preview: { width: 120, height: 120, borderWidth: 1, borderColor: colors.border, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F7F7FA', alignItems: 'center', justifyContent: 'center', gap: 8 },
  cover: { width: '100%', height: 120 }, image: { width: '100%', height: '100%' }, upload: { minHeight: 44, paddingHorizontal: 14, borderRadius: 8, backgroundColor: colors.primarySoft, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8 }, uploadText: { color: colors.primaryInk, fontSize: 12, fontWeight: '600' },
});
