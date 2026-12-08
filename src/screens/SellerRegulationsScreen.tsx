import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BookOpen, ChevronDown, ChevronUp, FileText } from 'lucide-react-native';
import { Page } from '../components/ui';
import source from '../data/seller-regulations.json';
import { parseRegulationBlocks, readSellerRegulations, type RegulationBlock } from '../features/seller-regulations';
import { colors, sectionHeading, ui } from '../theme';

const document = readSellerRegulations(source);
const chapters = document.chapters.map(chapter => ({ ...chapter, blocks: parseRegulationBlocks(chapter.markdown) }));
const articleCount = chapters.reduce((count, chapter) => count + chapter.blocks.filter(block => block.kind === 'heading').length, 0);

function InlineText({ value }: { value: string }) {
  return <>{value.split(/(\*\*.+?\*\*)/g).map((part, index) => part.startsWith('**') && part.endsWith('**') ? <Text key={index} style={s.bold}>{part.slice(2, -2)}</Text> : part)}</>;
}
function RegulationContent({ blocks }: { blocks: RegulationBlock[] }) {
  return <View style={s.content}>{blocks.map((block, index) => {
    if (block.kind === 'table') return <ScrollView key={index} horizontal showsHorizontalScrollIndicator accessibilityLabel="Bảng quy định" contentContainerStyle={s.table}>
      <View>{block.rows.map((row, rowIndex) => <View key={rowIndex} style={[s.tableRow, rowIndex === 0 && s.tableHead]}>{row.map((cell, cellIndex) => <View key={cellIndex} style={[s.cell, cellIndex === 0 && s.firstCell]}><Text selectable style={[s.body, rowIndex === 0 && s.bold]}><InlineText value={cell} /></Text></View>)}</View>)}</View>
    </ScrollView>;
    if (block.kind === 'heading') return <Text key={index} {...sectionHeading} {...(Platform.OS === 'web' ? { 'aria-level': 3 } : {})} selectable style={s.article}>{block.text}</Text>;
    if (block.kind === 'item') return <View key={index} style={s.listItem}><Text style={[s.body, s.marker]}>{block.marker}</Text><Text selectable style={[s.body, s.itemText]}><InlineText value={block.text} /></Text></View>;
    return <Text key={index} selectable style={s.body}><InlineText value={block.text} /></Text>;
  })}</View>;
}

export default function SellerRegulationsScreen() {
  const [open, setOpen] = useState<string[]>([chapters[0].id]);
  const allOpen = open.length === chapters.length;
  const toggle = (id: string) => setOpen(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]);
  return <Page title="Quy định dành cho nhà bán hàng" subtitle={`Phiên bản ${document.version}`} back compact maxWidth={1000} action={false}>
    <View style={s.intro}><View style={s.icon}><BookOpen size={25} color={colors.primaryInk} /></View><View style={s.introText}><Text style={s.introTitle}>Quyền và trách nhiệm của nhà bán hàng</Text><Text style={ui.small}>{chapters.length} chương · {articleCount} điều · Phiên bản {document.version}</Text><Text style={ui.small}>Chọn từng chương để đọc nội dung hoặc mở tất cả quy định.</Text></View></View>
    <View style={s.toolbar}><View style={s.toolbarLabel}><FileText size={17} color={colors.muted} /><Text style={ui.label}>Nội dung quy định</Text></View><Pressable accessibilityRole="button" onPress={() => setOpen(allOpen ? [] : chapters.map(chapter => chapter.id))} style={s.expandAll}><Text style={s.link}>{allOpen ? 'Thu gọn tất cả' : 'Mở tất cả'}</Text>{allOpen ? <ChevronUp size={15} color={colors.primaryInk} /> : <ChevronDown size={15} color={colors.primaryInk} />}</Pressable></View>
    {chapters.map((chapter, index) => {
      const expanded = open.includes(chapter.id);
      return <View key={chapter.id} style={s.chapter}><Pressable accessibilityRole="button" accessibilityLabel={chapter.title} accessibilityState={{ expanded }} onPress={() => toggle(chapter.id)} style={({ pressed }) => [s.chapterButton, pressed && { backgroundColor: colors.primarySoft }]}><Text style={s.chapterNumber}>{String(index + 1).padStart(2, '0')}</Text><Text {...sectionHeading} style={s.chapterTitle}>{chapter.title}</Text>{expanded ? <ChevronUp size={18} color={colors.primaryInk} /> : <ChevronDown size={18} color={colors.muted} />}</Pressable>{expanded && <RegulationContent blocks={chapter.blocks} />}</View>;
    })}
  </Page>;
}
const s = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 18, borderRadius: 12, backgroundColor: '#FFF1F2', borderWidth: 1, borderColor: '#F2DDE0' },
  icon: { width: 44, height: 44, borderRadius: 11, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center' }, introText: { flex: 1, minWidth: 0, gap: 6 }, introTitle: { color: colors.text, fontSize: 16, lineHeight: 23, fontWeight: '700' },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }, toolbarLabel: { flexDirection: 'row', alignItems: 'center', gap: 7 }, expandAll: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }, link: { color: colors.primaryInk, fontSize: 12, fontWeight: '600' },
  chapter: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }, chapterButton: { minHeight: 64, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }, chapterNumber: { fontSize: 12, fontWeight: '700', color: colors.primaryInk, backgroundColor: colors.primarySoft, padding: 8, borderRadius: 7 }, chapterTitle: { flex: 1, minWidth: 0, color: colors.text, fontSize: 12, lineHeight: 20, fontWeight: '700' },
  content: { padding: 18, paddingTop: 0, gap: 10 }, body: { fontSize: 13, lineHeight: 23, color: '#434550' }, article: { fontSize: 14, lineHeight: 23, fontWeight: '700', color: colors.text, marginTop: 12, marginBottom: 3 }, bold: { fontWeight: '700' }, listItem: { flexDirection: 'row', gap: 9 }, marker: { minWidth: 20 }, itemText: { flex: 1, minWidth: 0 },
  table: { paddingVertical: 4 }, tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border }, tableHead: { backgroundColor: '#FFF1F2' }, cell: { width: 320, padding: 12, borderRightWidth: 1, borderColor: colors.border }, firstCell: { width: 220 },
});
