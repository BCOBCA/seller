import React from 'react';
import { Text } from 'react-native';
import { Button, Card, Field } from './ui';
import type { CreateProductState } from '../features/use-create-product';
import { MAX_SPECIFICATION_TEXT } from '../features/product-create';
import { productSpecificationSuggestion } from '../features/product-specification-suggestions';
import { sectionHeading, ui } from '../theme';

export function ProductAttributeFields({ state }: { state: CreateProductState }) {
  const value = state.draft.specificationText;
  const suggestion = productSpecificationSuggestion(state.draft.categoryId, state.options?.categories ?? []);
  const next = value.trim() ? `${value}\n\n${suggestion}` : suggestion;
  return <Card>
    <Text {...sectionHeading} style={ui.title}>Thông số / thông tin bổ sung</Text>
    <Text style={ui.small}>Nhập tự do những thông tin phù hợp với sản phẩm. Gợi ý chỉ là dàn ý; bạn có thể sửa hoặc xóa bất kỳ dòng nào.</Text>
    <Button title="Chèn gợi ý theo danh mục" secondary disabled={state.busy || !state.draft.categoryId || next.length > MAX_SPECIFICATION_TEXT} onPress={() => state.setField('specificationText', next)} />
    <Field compact label="Thông số sản phẩm" multiline autoGrow style={{ minHeight: 180 }} value={value} maxLength={MAX_SPECIFICATION_TEXT} editable={!state.busy} onChangeText={text => state.setField('specificationText', text)} placeholder="Ví dụ: Chất liệu: cotton; hướng dẫn bảo quản…" />
    <Text style={ui.small}>{value.length.toLocaleString('vi-VN')} / 20.000 ký tự · Không bắt buộc</Text>
    {!!state.errors.specificationText && <Text accessibilityRole="alert" style={ui.error}>{state.errors.specificationText}</Text>}
  </Card>;
}
