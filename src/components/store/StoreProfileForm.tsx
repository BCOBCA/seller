import React from 'react';
import { StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import type { TextInputProps } from 'react-native';
import { SlidersHorizontal, Store } from 'lucide-react-native';
import { Field } from '../ui';
import { StoreChoicePicker } from './StoreChoicePicker';
import { StorePanel, visibilityItems } from './StoreProfileSummary';
import type { StoreTab } from './StoreProfileSummary';
import type { StoreProfileState } from '../../features/use-store-profile';
import { colors, ui } from '../../theme';

function ProfileField({ error, ...props }: TextInputProps & { label: string; error?: string }) {
  return <View style={styles.field}><Field {...props} style={error ? styles.invalid : undefined} />{!!error && <Text accessibilityRole="alert" style={ui.error}>{error}</Text>}</View>;
}

export function StoreProfileForm({ state, tab }: { state: StoreProfileState; tab: StoreTab }) {
  const { profile, draft, categories, regions, editing, busy, errors, setField } = state;
  const columns = useWindowDimensions().width >= 680;
  if (!profile || !draft) return null;
  const editable = editing && !busy;
  const field = (key: 'name' | 'description' | 'email' | 'phone' | 'website', label: string, props: TextInputProps = {}) => <ProfileField label={label} value={draft[key]} onChangeText={value => setField(key, value)} editable={editable} error={errors[key]} {...props} />;
  if (tab === 'settings') return <StorePanel title="Cài đặt hiển thị" Icon={SlidersHorizontal}>{visibilityItems.map(({ key, label, Icon }) => <View key={key} style={styles.setting}><Icon size={18} color={colors.primaryInk} /><Text style={[ui.label, styles.settingLabel]}>{label}</Text><Switch accessibilityLabel={label} disabled={state.blocked} value={draft.settings[key]} onValueChange={value => void state.saveSetting(key, value)} trackColor={{ false: colors.border, true: '#EFA7A5' }} thumbColor={draft.settings[key] ? colors.primaryAction : '#FFFFFF'} /></View>)}{busy && <Text accessibilityLiveRegion="polite" style={ui.small}>Đang lưu cài đặt…</Text>}</StorePanel>;
  return <View style={styles.group}>
    <StorePanel title="Chỉnh sửa thông tin cửa hàng" Icon={Store}><View style={styles.fields}>{field('name', 'Tên cửa hàng *', { maxLength: 200 })}{field('description', 'Giới thiệu cửa hàng', { multiline: true, maxLength: 5000, placeholder: 'Giới thiệu sản phẩm và dịch vụ của cửa hàng…' })}<View style={[styles.row, !columns && styles.stacked]}>{field('email', 'Email liên hệ', { keyboardType: 'email-address', autoCapitalize: 'none', autoCorrect: false, maxLength: 255 })}{field('phone', 'Số điện thoại liên hệ', { keyboardType: 'phone-pad', maxLength: 16 })}</View>{field('website', 'Website', { placeholder: 'https://…', autoCapitalize: 'none', autoCorrect: false, maxLength: 255 })}<StoreChoicePicker label="Ngành hàng kinh doanh" selected={draft.categoryIds} options={categories} onChange={ids => setField('categoryIds', ids)} editable={editable} /><StoreChoicePicker label="Phạm vi hoạt động" selected={draft.provinces ? draft.provinces.split(',').map(value => value.trim()) : []} options={['Toàn quốc', ...regions].map(name => ({ id: name, name }))} onChange={values => setField('provinces', values.join(', '))} editable={editable} nationwide /></View></StorePanel>
  </View>;
}

const styles = StyleSheet.create({ group: { gap: 16 }, fields: { gap: 16, marginTop: 8 }, row: { flexDirection: 'row', gap: 16 }, stacked: { flexDirection: 'column' }, field: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 0, gap: 6 }, invalid: { borderColor: '#C63834' }, setting: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: 1, borderBottomColor: '#EEF0F5' }, settingLabel: { flex: 1 } });
