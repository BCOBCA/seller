import { expect, it } from 'vitest';
import source from '../src/data/seller-regulations.json';
import { parseRegulationBlocks, readSellerRegulations } from '../src/features/seller-regulations';

it('keeps the complete supplied policy with all chapters and articles in order', async () => {
  const doc = readSellerRegulations(source);
  expect(doc.version).toBe('1.0');
  expect(doc.chapters).toHaveLength(17);
  const articles = doc.chapters.flatMap(chapter => [...chapter.markdown.matchAll(/^### Điều (\d+)\./gm)].map(match => Number(match[1])));
  expect(articles).toEqual(Array.from({length:52}, (_,index)=>index+1));
  expect(source).toContain('Quy định này có hiệu lực kể từ ngày được Sàn chính thức công bố.');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(source));
  expect(Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('')).toBe('85c8ef508692074ef30c364e14447e5ea3302693127e9f14d863c212cdbfc1f8');
});
it('preserves numbered/bulleted text, emphasis and every table cell', () => {
  const blocks = parseRegulationBlocks('### Điều 1. Ví dụ\n\n1. Nội dung **quan trọng**.\n- Mục thứ hai.\n\n| Cột A | Cột B |\n|---|---|\n| Một | Hai |\n\nĐoạn cuối.');
  expect(blocks).toEqual([
    {kind:'heading',text:'Điều 1. Ví dụ'},
    {kind:'item',marker:'1.',text:'Nội dung **quan trọng**.'},
    {kind:'item',marker:'•',text:'Mục thứ hai.'},
    {kind:'table',rows:[['Cột A','Cột B'],['Một','Hai']]},
    {kind:'paragraph',text:'Đoạn cuối.'},
  ]);
});
