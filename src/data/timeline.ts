export interface TimelineItem {
  period: string; // e.g. "2019 – 2022"
  title: string;
  organisation?: string;
  description?: string;
  image?: { src: string; alt: string }; // optional logo or photo shown beside the entry
}
