export function downloadFile(name: string, content: string, type: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function escapeCsv(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}
