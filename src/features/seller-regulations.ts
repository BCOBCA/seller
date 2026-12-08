export type RegulationBlock = { kind: 'heading' | 'paragraph'; text: string } | { kind: 'item'; marker: string; text: string } | { kind: 'table'; rows: string[][] };

export function readSellerRegulations(source: string) {
  const sections = source.replace(/\r\n/g, '\n').split(/^## /m);
  const title = sections[0].match(/^# (.+)$/m)?.[1] ?? '';
  const version = sections[0].match(/\*\*Phiên bản: (.+?)\*\*/)?.[1] ?? '';
  const chapters = sections.slice(1).map((section, index) => {
    const split = section.indexOf('\n');
    return { id: `chapter-${index + 1}`, title: section.slice(0, split).trim(), markdown: section.slice(split + 1).trim() };
  });
  return { title, version, chapters };
}

export function parseRegulationBlocks(markdown: string): RegulationBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: RegulationBlock[] = [];
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index].trim();
    if (!line) continue;
    if (line.startsWith('|')) {
      const rows: string[][] = [];
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        const row = lines[index].trim();
        if (!/^\|[\s:|\-]+\|$/.test(row)) rows.push(row.slice(1, -1).split('|').map(cell => cell.trim()));
        index++;
      }
      index--; blocks.push({ kind: 'table', rows }); continue;
    }
    if (line.startsWith('### ')) { blocks.push({ kind: 'heading', text: line.slice(4) }); continue; }
    const item = line.match(/^(\d+\.|-)\s+(.+)$/);
    if (item) { blocks.push({ kind: 'item', marker: item[1] === '-' ? '•' : item[1], text: item[2] }); continue; }
    blocks.push({ kind: 'paragraph', text: line });
  }
  return blocks;
}
