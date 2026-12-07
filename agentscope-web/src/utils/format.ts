export function formatDateTime(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function initialOf(name?: string | null): string {
  return (name || '?').trim().slice(0, 1).toUpperCase();
}

export const EXPERIENCE_LABELS: Record<string, string> = {
  experience: '经验分享',
  failure: '失败复盘',
  question: '问题记录',
};

export function experienceLabel(type: string): string {
  return EXPERIENCE_LABELS[type] ?? '经验分享';
}
