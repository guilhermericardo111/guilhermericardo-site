// Career timeline data for Economics. Real entries go here (one object per item).
// Left empty on purpose: no personal information is invented.
export interface TimelineItem {
  period: string; // e.g. "2019 – 2022"
  title: string;
  organisation?: string;
  description?: string;
}
export const economicsCareer = {
  academic: [] as TimelineItem[],
  experience: [] as TimelineItem[],
  skills: [] as string[],
  qualifications: [] as TimelineItem[],
};
