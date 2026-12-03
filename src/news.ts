import { parse } from 'yaml';
import externalNews from './data/external-news.json';
import mediaCoverageRaw from './content/config/media-coverage.yaml?raw';

export interface ExternalNewsItem {
  title: string;
  link: string;
  date: string;
  excerpt?: string | null;
  image?: string | null;
  source: string;
}

// 自动抓取的 UMD 新闻 + 人工维护的外部媒体报道（media-coverage.yaml），按日期倒序
const mediaCoverage: ExternalNewsItem[] = parse(mediaCoverageRaw) ?? [];

export const inTheNewsItems: ExternalNewsItem[] = [
  ...(externalNews as ExternalNewsItem[]),
  ...mediaCoverage,
].sort((a, b) => +new Date(b.date) - +new Date(a.date));
