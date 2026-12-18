export interface MemoryBreakdownItem {
  group: string;
  label: string;
  count: number;
}

export interface MemoryEntry {
  doc_id: string;
  kind: string;
  group: string;
  text: string;
}

export interface MemoryStats {
  total: number;
  breakdown: MemoryBreakdownItem[];
  recent_entries: MemoryEntry[];
}
