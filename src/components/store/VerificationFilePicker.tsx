import React, { useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, CloudUpload, FileText, X } from 'lucide-react-native';
import { validateVerificationFile, verificationFileAccept } from '../../features/verification-documents';

export function VerificationFilePicker({ label, file, onChange, disabled = false, error: fieldError }: { label: string; file?: File; onChange: (file?: File) => void; disabled?: boolean; error?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const preview = image?.file === file ? image?.url : undefined;
  useEffect(() => {
    if (Platform.OS !== 'web' || !file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') setImage({ file, url: reader.result }); };
    reader.readAsDataURL(file);
    return () => { reader.onload = null; reader.abort(); };
  }, [file]);
  const select = (files?: FileList | null) => {
    setDragging(false);
    if (disabled) return;
    if (!files?.length) return;
    if (files.length !== 1) { setError('Vui lòng chọn một tệp cho mỗi mục.'); return; }
    const next = files[0];
    const invalid = validateVerificationFile(next);
    setError(invalid);
    if (!invalid) onChange(next);
  };
  const content = <>
    {file ? <View style={styles.selected}>
      {preview ? <Image accessibilityLabel={`Xem trước ${label}`} source={{ uri: preview }} resizeMode="contain" style={styles.thumbnail} /> : <FileText size={26} color="#E51629" />}
      <View style={styles.fileInfo}><Text numberOfLines={1} style={styles.fileName}>{file.name}</Text><Text style={styles.meta}>{(file.size / 1024 / 1024).toFixed(2)} MB · Đã chọn</Text></View>
      <CheckCircle2 size={17} color="#27884C" />
    </View> : <><CloudUpload size={23} strokeWidth={1.6} color="#EC1428" /><Text style={styles.prompt}>Kéo thả tệp vào đây hoặc <Text style={styles.link}>Chọn tệp</Text></Text></>}
  </>;
  return <View style={styles.wrapper}>
    {Platform.OS === 'web' ? <>
      <input ref={input} type="file" disabled={disabled} accept={verificationFileAccept} aria-label={`Chọn tệp ${label}`} style={{ display: 'none' }} onChange={event => { select(event.target.files); event.target.value = ''; }} />
      <div style={{ width: '100%' }} onDragOver={event => { event.preventDefault(); if (!disabled) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); select(event.dataTransfer.files); }}>
        <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} accessibilityLabel={`${file ? 'Thay đổi' : 'Chọn tệp'} ${label}`} onPress={() => input.current?.click()} style={({ pressed }) => [styles.dropzone, dragging && styles.dragging, !!file && styles.hasFile, pressed && styles.pressed]}>{content}</Pressable>
      </div>
    </> : <View style={styles.dropzone}><CloudUpload size={23} color="#EC1428" /><Text style={styles.prompt}>Mở trang seller trên trình duyệt để chọn giấy tờ.</Text></View>}
    {file && <Pressable accessibilityRole="button" disabled={disabled} accessibilityLabel={`Bỏ tệp ${label}`} onPress={() => { onChange(undefined); setError(''); }} style={styles.remove}><X size={13} color="#6B7282" /><Text style={styles.removeText}>Bỏ tệp</Text></Pressable>}
    {!!(error || fieldError) && <Text accessibilityRole="alert" style={styles.error}>{error || fieldError}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, minWidth: 0, gap: 5 },
  dropzone: { width: '100%', minHeight: 80, borderWidth: 1, borderStyle: 'dashed', borderColor: '#AEB5C7', borderRadius: 11, alignItems: 'center', justifyContent: 'center', gap: 7, padding: 12, backgroundColor: '#FDFDFF' },
  dragging: { borderColor: '#EC1428', backgroundColor: '#FFF0F2' }, hasFile: { borderColor: '#9ACBA9', backgroundColor: '#F8FCF9' }, pressed: { opacity: .7 },
  prompt: { fontSize: 11, lineHeight: 17, color: '#586175', textAlign: 'center' }, link: { color: '#E51629', fontWeight: '700' },
  selected: { flexDirection: 'row', alignItems: 'center', gap: 9, width: '100%' }, fileInfo: { flex: 1, minWidth: 0, gap: 4 }, fileName: { color: '#283142', fontSize: 12, fontWeight: '600' }, meta: { color: '#647164', fontSize: 10 }, thumbnail: { width: 42, height: 42, borderRadius: 5 },
  remove: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', minHeight: 28, gap: 4, paddingHorizontal: 4 }, removeText: { fontSize: 11, color: '#6B7282' }, error: { color: '#C32130', fontSize: 11, lineHeight: 17 },
});
