import React, { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { BadgeCheck, CheckCircle2, FileText, IdCard, Image as ImageIcon, Info, Layers, Megaphone, ShieldCheck, Upload } from 'lucide-react-native';
import type { StoreProfile } from '../../features/store-profile';
import { buildVerificationForm, validateVerificationSubmission, verificationDocuments } from '../../features/verification-documents';
import type { VerificationFiles, VerificationLegal } from '../../features/verification-documents';
import { VerificationFilePicker } from './VerificationFilePicker';
import { dateTime, sectionHeading } from '../../theme';
import { ApiError } from '../../services/client';

export function StoreVerificationPage({ profile, onSubmit, blocked = false, onReload }: {
  profile: StoreProfile; onSubmit?: (form: FormData) => Promise<boolean>; blocked?: boolean; onReload?: () => void;
}) {
  const [files, setFiles] = useState<VerificationFiles>({});
  const [legal, setLegal] = useState<VerificationLegal>({ legalName: profile.verification?.legalName ?? '', taxCode: profile.verification?.taxCode ?? '', representativeName: profile.verification?.representativeName ?? '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const [sending, setSending] = useState(false);
  const submissionId = useRef<string | null>(null);
  const inFlight = useRef(false);
  const width = useWindowDimensions().width;
  const stacked = width < 900;
  const mobile = width < 600;
  const verification = profile.verification;
  const pending = verification?.status === 0;
  const locked = blocked || sending;
  const invalid = validateVerificationSubmission(legal, files);
  const canSubmit = !!onSubmit && !locked && !profile.isVerified && !pending && !Object.keys(invalid).length && Platform.OS === 'web';
  const submit = async () => {
    if (inFlight.current || locked || !onSubmit) return;
    setErrors(invalid); setError(''); setConflict(false);
    if (Object.keys(invalid).length) return;
    inFlight.current = true; setSending(true);
    try {
      submissionId.current ??= globalThis.crypto.randomUUID();
      const form = buildVerificationForm(submissionId.current, profile.updatedAt, legal, files);
      if (await onSubmit(form)) { setFiles({}); submissionId.current = null; }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi hồ sơ. Vui lòng thử lại.');
      setConflict(reason instanceof ApiError && reason.status === 409);
    } finally { inFlight.current = false; setSending(false); }
  };
  const updateLegal = (key: keyof VerificationLegal, value: string) => {
    setLegal(current => ({ ...current, [key]: value }));
    submissionId.current = null; setErrors(current => ({ ...current, [key]: '' })); setError('');
  };
  return <View style={[styles.columns, stacked && styles.stacked]}>
    <View style={[styles.mainColumn, stacked && styles.stackedColumn]}>
      {!profile.isVerified && !pending && <View style={styles.panel}>
        <View style={styles.panelHeading}><Upload size={19} color="#ED1428" /><Text {...sectionHeading} style={styles.panelTitle}>Tải lên giấy tờ xác minh</Text></View>
        <View style={styles.legalForm}>
          {([
            { key: 'legalName', label: 'Tên pháp lý / Hộ kinh doanh', maxLength: 255 },
            { key: 'taxCode', label: 'Mã số thuế', maxLength: 30 },
            { key: 'representativeName', label: 'Họ tên người đại diện', maxLength: 200 },
          ] as const).map(field => <View key={field.key} style={styles.field}>
            <Text style={styles.documentTitle}>{field.label} <Text style={styles.required}>*</Text></Text>
            <TextInput accessibilityLabel={field.label} aria-required={true} aria-invalid={!!errors[field.key]} value={legal[field.key]} editable={!locked} maxLength={field.maxLength} onChangeText={value => updateLegal(field.key, value)} onBlur={() => setErrors(current => ({ ...current, [field.key]: invalid[field.key] ?? '' }))} style={[styles.input, !!errors[field.key] && styles.invalidInput]} />
            {!!errors[field.key] && <Text accessibilityRole="alert" style={styles.errorText}>{errors[field.key]}</Text>}
          </View>)}
        </View>
        <Text style={styles.intro}>Giấy phép kinh doanh và CCCD người đại diện <Text style={styles.required}>*</Text></Text>
        {verificationDocuments.map(item => {
          const Icon = item.id === 'license' ? FileText : IdCard;
          return <View key={item.id} style={[styles.documentRow, mobile && styles.documentStack]}>
            <View style={styles.documentInfo}><View style={styles.documentIcon}><Icon size={24} color="#ED1428" strokeWidth={1.6} /></View><View style={styles.documentText}><Text style={styles.documentTitle}>{item.label} <Text style={styles.required}>*</Text></Text><Text style={styles.hint}>{item.hint}</Text></View></View>
            <VerificationFilePicker label={item.label} file={files[item.id]} disabled={locked} error={errors[item.id]} onChange={file => { setFiles(current => ({ ...current, [item.id]: file })); submissionId.current = null; setErrors(current => ({ ...current, [item.id]: '' })); setError(''); }} />
          </View>;
        })}
        <View style={styles.footer}>
          {!!error && <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>}
          {conflict && onReload && <Pressable accessibilityRole="button" onPress={onReload} disabled={locked}><Text style={styles.reloadText}>Tải lại trạng thái hồ sơ</Text></Pressable>}
          <Pressable accessibilityRole="button" accessibilityLabel="Gửi hồ sơ xác minh" accessibilityState={{ disabled: !canSubmit, busy: sending }} disabled={!canSubmit} onPress={() => void submit()} style={[styles.submit, !canSubmit && styles.disabledSubmit]}>{sending ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Upload size={17} color="#FFFFFF" />}<Text style={styles.submitText}>{sending ? 'Đang gửi hồ sơ…' : verification?.status === 2 ? 'Gửi lại hồ sơ xác minh' : 'Gửi hồ sơ xác minh'}</Text></Pressable>
          <Text style={styles.unavailable}>{sending ? 'Đang tải giấy tờ lên. Vui lòng giữ trang này mở.' : 'Điền thông tin pháp lý và chọn đủ ba giấy tờ để gửi xét duyệt.'}</Text>
        </View>
      </View>}
      {(verification || profile.isVerified) && <View style={styles.panel}>
        <View style={styles.panelHeading}><BadgeCheck size={19} color="#ED1428" /><Text {...sectionHeading} style={styles.panelTitle}>Thông tin hồ sơ hiện tại</Text></View>
        <Text accessibilityLiveRegion="polite" style={styles.applicationStatus}>{profile.isVerified || verification?.status === 1 ? 'Đã được xác minh' : pending ? 'Hồ sơ đang chờ xét duyệt' : 'Hồ sơ cần bổ sung'}</Text>
        {pending && <Text style={styles.hint}>Giấy tờ đã được gửi thành công. Bạn sẽ xem được kết quả xét duyệt tại đây.</Text>}
        {verification && <>
          {verification.submittedAt && <Text style={styles.hint}>Đã gửi: {dateTime(verification.submittedAt)}</Text>}
          {[['Tên pháp lý', verification.legalName], ['Mã số thuế', verification.taxCode], ['Người đại diện', verification.representativeName]].map(([label, value]) => <View key={label} style={styles.legalRow}><Text style={styles.hint}>{label}</Text><Text selectable style={styles.legalValue}>{value || 'Chưa cập nhật'}</Text></View>)}
          {verification.documents?.map(document => <View key={document.kind} style={styles.submittedDocument}><FileText size={18} color="#28734C" /><View style={styles.documentText}><Text style={styles.documentTitle}>{verificationDocuments.find(item => item.id === document.kind)?.label ?? 'Giấy tờ đã gửi'}</Text><Text numberOfLines={1} style={styles.hint}>{document.fileName} · {(document.size / 1024 / 1024).toFixed(2)} MB</Text></View><CheckCircle2 size={17} color="#28734C" /></View>)}
          {!!verification.rejectionReason && <Text accessibilityRole="alert" style={styles.rejection}>{verification.rejectionReason}</Text>}
        </>}
      </View>}
    </View>
    <View style={[styles.aside, stacked && styles.stackedColumn]}>
      <View style={styles.panel}>
        <View style={styles.panelHeading}><Info size={19} color="#ED1428" /><Text {...sectionHeading} style={styles.panelTitle}>Hướng dẫn và lưu ý</Text></View>
        <View style={styles.guide}><ImageIcon size={23} color="#ED1428" /><View style={styles.guideText}><Text style={styles.documentTitle}>Định dạng tệp hỗ trợ</Text><Text style={styles.hint}>JPG, JPEG, PNG, PDF</Text></View></View>
        <View style={styles.guide}><Layers size={23} color="#ED1428" /><View style={styles.guideText}><Text style={styles.documentTitle}>Dung lượng tối đa</Text><Text style={styles.hint}>Mỗi tệp không quá 10 MB</Text></View></View>
        <View style={styles.notes}><View style={styles.panelHeading}><Megaphone size={19} color="#ED1428" /><Text style={styles.noteTitle}>Lưu ý:</Text></View>{['Giấy tờ phải rõ ràng, đầy đủ thông tin, không bị mờ, lóa hoặc cắt góc.', 'Thông tin trên giấy tờ phải trùng khớp với thông tin cửa hàng đã đăng ký.', 'CCCD phải có đủ mặt trước và mặt sau của cùng người đại diện, còn hiệu lực.', 'Chỉ sử dụng giấy tờ do cơ quan có thẩm quyền cấp.'].map(note => <View key={note} style={styles.noteRow}><Text style={styles.bullet}>•</Text><Text style={styles.noteText}>{note}</Text></View>)}</View>
        <View style={styles.privacy}><ShieldCheck size={18} color="#687184" /><Text style={styles.hint}>Giấy tờ chứa thông tin cá nhân. Chỉ chọn tệp trên thiết bị bạn tin cậy.</Text></View>
      </View>
      {profile.isVerified && <View style={styles.verifiedNote}><CheckCircle2 size={19} color="#28734C" /><Text style={styles.hint}>Trạng thái xác minh của cửa hàng đang có hiệu lực.</Text></View>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 }, stacked: { flexDirection: 'column', alignItems: 'stretch' }, mainColumn: { flexGrow: 1.6, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 16 }, aside: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 16 }, stackedColumn: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: '100%' },
  panel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8EAF2', borderRadius: 14, padding: 20, boxShadow: '0 3px 12px rgba(35,39,65,.035)' },
  panelHeading: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 }, panelTitle: { flex: 1, color: '#20232D', fontSize: 14, lineHeight: 21, fontWeight: '700' },
  intro: { fontSize: 11, color: '#687184', lineHeight: 18, paddingBottom: 5 }, required: { color: '#E51629' }, documentRow: { flexDirection: 'row', gap: 18, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEF0F5', paddingVertical: 16 }, documentStack: { flexDirection: 'column', alignItems: 'stretch', gap: 12 }, documentInfo: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }, documentIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFF0F2', alignItems: 'center', justifyContent: 'center' }, documentText: { flex: 1, minWidth: 0, gap: 4 }, documentTitle: { color: '#20232D', fontSize: 12, fontWeight: '700', lineHeight: 19 }, hint: { color: '#586175', fontSize: 11, lineHeight: 18 },
  footer: { alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEF0F5', paddingTop: 18, gap: 10 }, submit: { flexDirection: 'row', gap: 8, minHeight: 44, paddingHorizontal: 30, borderRadius: 10, backgroundColor: '#ED1428', alignItems: 'center', justifyContent: 'center' }, disabledSubmit: { backgroundColor: '#DF7B85' }, submitText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' }, unavailable: { maxWidth: 430, color: '#768095', fontSize: 11, lineHeight: 18, textAlign: 'center' },
  legalForm: { gap: 12, paddingBottom: 20 }, field: { gap: 6 }, input: { minHeight: 44, borderWidth: 1, borderColor: '#DCE0EA', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#20232D', backgroundColor: '#FFFFFF' }, invalidInput: { borderColor: '#C32130' }, errorText: { color: '#C32130', fontSize: 12, lineHeight: 18 }, reloadText: { color: '#E51629', fontSize: 12, textDecorationLine: 'underline' }, applicationStatus: { color: '#303A4D', fontSize: 14, fontWeight: '700', marginBottom: 10 }, submittedDocument: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#EEF0F5' },
  guide: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F6F7FA', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 8 }, guideText: { flex: 1, minWidth: 0 }, notes: { borderTopWidth: 1, borderTopColor: '#E8EAF2', marginTop: 12, paddingTop: 16 }, noteTitle: { color: '#E51629', fontSize: 13, fontWeight: '700' }, noteRow: { flexDirection: 'row', gap: 8, marginBottom: 7 }, bullet: { color: '#E51629', lineHeight: 18 }, noteText: { flex: 1, color: '#414B60', fontSize: 11, lineHeight: 18 }, privacy: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingTop: 12 },
  legalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 8 }, legalValue: { flex: 1, textAlign: 'right', color: '#303A4D', fontSize: 12, lineHeight: 18 }, rejection: { color: '#C32130', backgroundColor: '#FFF0F2', padding: 12, borderRadius: 8, fontSize: 12, lineHeight: 19, marginTop: 8 }, verifiedNote: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
});
