export enum DocumentType {
  PDF = 'PDF',
  DOCX = 'DOCX',
  TXT = 'TXT',
  XLSX = 'XLSX',
}

export enum DocumentStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  INDEXED = 'INDEXED',
  FAILED = 'FAILED',
}

export interface IDocument {
  id: number;
  project: number;
  uploaded_by: number | null;
  uploaded_by_name: string | null;
  title: string;
  file: string;
  document_type: DocumentType;
  document_type_display: string;
  file_size_bytes: number;
  status: DocumentStatus;
  status_display: string;
  chunks_count: number;
  error_message: string;
  indexed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentStatsResponse {
  total_documents: number;
  total_chunks: number;
  by_status: Record<DocumentStatus, number>;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}