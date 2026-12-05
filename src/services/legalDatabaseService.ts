import { LegalDocument, LegalValidityCheckResult } from '../types';
import { geminiKeyService } from './geminiKeyService';
import { notebookLMService } from './notebooklmService';
import { offlineModeService } from './offlineModeService';

const DB_NAME = 'bti_legal_docs_db';
const DB_VERSION = 1;
const STORE_NAME = 'legal_documents';

export interface BatchIngestItemStatus {
  fileName: string;
  status: 'PENDING' | 'READING' | 'OCR_PARSING' | 'SAVING' | 'CHECKING_VALIDITY' | 'DONE' | 'ERROR';
  message: string;
  documentId?: string;
  version?: number;
  isUpdate?: boolean;
}

function getHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...geminiKeyService.getAuthHeaders()
  };
}

class LegalDatabaseService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private openDB(): Promise<IDBDatabase> {
    if (typeof window === 'undefined' || !window.indexedDB) {
      return Promise.reject(new Error('IndexedDB không được hỗ trợ.'));
    }
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('documentNumber', 'documentNumber', { unique: false });
          store.createIndex('uploadedAt', 'uploadedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });

    return this.dbPromise;
  }

  async getAllFromIndexedDB(): Promise<LegalDocument[]> {
    try {
      const db = await this.openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const items = (req.result || []) as LegalDocument[];
          items.sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0));
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } catch {
      return [];
    }
  }

  async saveAllToIndexedDB(docs: LegalDocument[]): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.clear();
        for (const doc of docs) {
          store.put(doc);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('[LegalDatabaseService] IndexedDB saveAll warning:', err);
    }
  }

  async putToIndexedDB(doc: LegalDocument): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(doc);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('[LegalDatabaseService] IndexedDB put warning:', err);
    }
  }

  async deleteFromIndexedDB(id: string): Promise<void> {
    try {
      const db = await this.openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (err) {
      console.warn('[LegalDatabaseService] IndexedDB delete warning:', err);
    }
  }

  /**
   * Fetch documents from Server Vault and merge with local IndexedDB cache
   */
  async syncFromServer(): Promise<LegalDocument[] | null> {
    if (offlineModeService.isEffectiveOffline()) {
      return null;
    }
    try {
      const resp = await fetch('/api/legal-docs');
      if (!resp.ok) return null;
      const data = await resp.json();
      if (Array.isArray(data?.documents)) {
        if (data.documents.length > 0) {
          await this.saveAllToIndexedDB(data.documents);
        }
        return data.documents as LegalDocument[];
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * Upsert a document to Server Vault + IndexedDB (or Offline Outbox when offline)
   */
  async upsertDocument(
    doc: LegalDocument,
    fileBase64?: string,
    changeNote?: string
  ): Promise<{ document: LegalDocument; isUpdate: boolean }> {
    let savedDoc: LegalDocument = {
      ...doc,
      validityStatus: doc.validityStatus || 'ACTIVE',
      version: doc.version || 1
    };
    let isUpdate = false;

    if (offlineModeService.isEffectiveOffline()) {
      await this.putToIndexedDB(savedDoc);
      await offlineModeService.enqueueOfflineMutation(
        'LEGAL_DOC_UPSERT',
        { document: savedDoc, fileBase64, changeNote },
        savedDoc.title
      );
      return { document: savedDoc, isUpdate };
    }

    try {
      const resp = await fetch('/api/legal-docs/upsert', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ document: savedDoc, fileBase64, changeNote })
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data?.document) {
          savedDoc = data.document;
          isUpdate = Boolean(data.isUpdate);
        }
      } else {
        await offlineModeService.enqueueOfflineMutation(
          'LEGAL_DOC_UPSERT',
          { document: savedDoc, fileBase64, changeNote },
          savedDoc.title
        );
      }
    } catch (err) {
      console.warn('[LegalDatabaseService] Server upsert fallback to Offline Outbox:', err);
      await offlineModeService.enqueueOfflineMutation(
        'LEGAL_DOC_UPSERT',
        { document: savedDoc, fileBase64, changeNote },
        savedDoc.title
      );
    }

    await this.putToIndexedDB(savedDoc);
    return { document: savedDoc, isUpdate };
  }

  async deleteDocument(id: string): Promise<void> {
    await this.deleteFromIndexedDB(id);
    if (offlineModeService.isEffectiveOffline()) {
      await offlineModeService.enqueueOfflineMutation('LEGAL_DOC_DELETE', { id }, `Xóa văn bản ${id}`);
      return;
    }
    try {
      const resp = await fetch(`/api/legal-docs/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!resp.ok && resp.status !== 404) {
        await offlineModeService.enqueueOfflineMutation('LEGAL_DOC_DELETE', { id }, `Xóa văn bản ${id}`);
      }
    } catch {
      await offlineModeService.enqueueOfflineMutation('LEGAL_DOC_DELETE', { id }, `Xóa văn bản ${id}`);
    }
  }

  /**
   * Auto-lookup legal validity, replacements and amendments via Gemini + Google Search Grounding
   */
  async checkDocumentValidity(doc: Pick<LegalDocument, 'id' | 'documentNumber' | 'title' | 'issuedDate'>): Promise<LegalValidityCheckResult> {
    const resp = await fetch('/api/legal-docs/check-validity', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        id: doc.id,
        documentNumber: doc.documentNumber,
        title: doc.title,
        issuedDate: doc.issuedDate
      })
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error || `HTTP ${resp.status}: Tra cứu hiệu lực thất bại.`);
    }
    const data = await resp.json();
    return data.result as LegalValidityCheckResult;
  }

  /**
   * Fetch webpage text on server & parse with AI OCR
   */
  async ingestFromUrlOrText(params: {
    url?: string;
    rawText?: string;
    titleHint?: string;
    uploadedBy?: string;
    autoCheckValidity?: boolean;
  }): Promise<{ document: LegalDocument; isUpdate: boolean }> {
    let textContent = (params.rawText || '').trim();
    if (params.url && !textContent) {
      const fetchResp = await fetch('/api/legal-docs/fetch-url', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ url: params.url.trim() })
      });
      if (!fetchResp.ok) {
        const err = await fetchResp.json().catch(() => ({}));
        throw new Error(err.error || 'Không thể tải nội dung từ URL.');
      }
      const fetchData = await fetchResp.json();
      textContent = fetchData.text || '';
    }

    if (!textContent) {
      throw new Error('Không có nội dung văn bản để phân tích.');
    }

    const parsed = await notebookLMService.parseLegalDocument({
      rawText: textContent,
      fileName: params.titleHint || params.url || 'van-ban-phap-ly.txt',
      mimeType: 'text/plain'
    });

    const newDoc: LegalDocument = {
      id: `DOC_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: parsed?.title || params.titleHint || 'Văn bản pháp lý mới',
      documentNumber: parsed?.documentNumber || `VB_${new Date().getFullYear()}`,
      issuingAuthority: parsed?.issuingAuthority || 'Cơ quan có thẩm quyền',
      issuedDate: parsed?.issuedDate || new Date().toISOString().slice(0, 10),
      issueDate: parsed?.issuedDate || new Date().toISOString().slice(0, 10),
      effectiveDate: parsed?.effectiveDate || parsed?.issuedDate || new Date().toISOString().slice(0, 10),
      type: parsed?.type || 'QUY_DINH_KHAC',
      domain: parsed?.domain || 'MIEN_4',
      relatedDomains: parsed?.relatedDomains || [parsed?.domain || 'MIEN_4'],
      summary: parsed?.summary || textContent.slice(0, 300),
      fullText: textContent,
      keyArticles: parsed?.keyArticles?.length
        ? parsed.keyArticles
        : [{ article: 'Nội dung trích xuất', content: textContent.slice(0, 500) }],
      sourceUrl: params.url?.trim() || undefined,
      uploadedAt: Date.now(),
      uploadedBy: params.uploadedBy || 'Quản trị viên'
    };

    const upserted = await this.upsertDocument(newDoc, undefined, params.url ? `Nạp từ URL: ${params.url}` : 'Nạp từ văn bản dán');
    if (params.autoCheckValidity) {
      try {
        const validity = await this.checkDocumentValidity(upserted.document);
        upserted.document.validityStatus = validity.status;
        upserted.document.replacedBy = validity.replacedBy;
        upserted.document.amendedBy = validity.amendedBy;
        upserted.document.lastValidityCheck = validity;
        await this.putToIndexedDB(upserted.document);
      } catch {}
    }

    return upserted;
  }

  /**
   * Batch Ingestion Queue for multiple continuous file uploads
   */
  async ingestFilesBatch(
    files: File[],
    options: {
      uploadedBy?: string;
      autoCheckValidity?: boolean;
      onProgress?: (statuses: BatchIngestItemStatus[]) => void;
    } = {}
  ): Promise<{ results: LegalDocument[]; statuses: BatchIngestItemStatus[] }> {
    const statuses: BatchIngestItemStatus[] = files.map((f) => ({
      fileName: f.name,
      status: 'PENDING',
      message: 'Đang chờ trong hàng đợi...'
    }));
    const emit = () => options.onProgress?.([...statuses]);
    emit();

    const results: LegalDocument[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        statuses[i] = { ...statuses[i], status: 'READING', message: 'Đang đọc tệp & tạo mã băm...' };
        emit();

        const isPlainText =
          file.type?.includes('text') ||
          file.name.endsWith('.txt') ||
          file.name.endsWith('.csv') ||
          file.name.endsWith('.json');
        const textContent = isPlainText ? await file.text().catch(() => '') : '';

        const fileBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            resolve(res.includes(',') ? res.split(',')[1] : res);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        statuses[i] = { ...statuses[i], status: 'OCR_PARSING', message: 'AI Gemini đang OCR & bóc tách điều khoản...' };
        emit();

        let parsed: any = null;
        try {
          parsed = await notebookLMService.parseLegalDocument({
            fileBase64,
            mimeType: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'text/plain'),
            fileName: file.name,
            rawText: isPlainText ? textContent : undefined
          });
        } catch (aiErr) {
          console.warn('[BatchIngest] OCR fallback:', aiErr);
        }

        statuses[i] = { ...statuses[i], status: 'SAVING', message: 'Đang lưu vào Server Vault & IndexedDB...' };
        emit();

        const filenameNoExt = file.name.replace(/\.[^/.]+$/, '');
        const candidateDoc: LegalDocument = {
          id: `DOC_${Date.now()}_${i}`,
          title: parsed?.title || filenameNoExt,
          documentNumber: parsed?.documentNumber || `VB_${Math.floor(100 + Math.random() * 900)}/${new Date().getFullYear()}`,
          issuingAuthority: parsed?.issuingAuthority || 'Cơ quan có thẩm quyền',
          issuedDate: parsed?.issuedDate || new Date().toISOString().slice(0, 10),
          issueDate: parsed?.issuedDate || new Date().toISOString().slice(0, 10),
          effectiveDate: parsed?.effectiveDate || parsed?.issuedDate || new Date().toISOString().slice(0, 10),
          type: parsed?.type || (file.name.endsWith('.pdf') ? 'LUAT' : 'QUY_DINH_KHAC'),
          domain: parsed?.domain || 'MIEN_4',
          relatedDomains: parsed?.relatedDomains || [parsed?.domain || 'MIEN_4'],
          summary: parsed?.summary || (textContent ? textContent.slice(0, 300) : 'Văn bản pháp lý cập nhật.'),
          fullText: parsed?.extractedTextSnippet || textContent || parsed?.summary || file.name,
          keyArticles: parsed?.keyArticles?.length
            ? parsed.keyArticles
            : [{ article: 'Trích đoạn 1', content: (parsed?.summary || textContent || 'Nội dung văn bản').slice(0, 300) }],
          fileName: file.name,
          fileSize: file.size,
          uploadedAt: Date.now(),
          uploadedBy: options.uploadedBy || 'Quản trị viên'
        };

        const { document: savedDoc, isUpdate } = await this.upsertDocument(
          candidateDoc,
          fileBase64,
          `Nạp hàng loạt từ tệp ${file.name}`
        );

        if (options.autoCheckValidity) {
          statuses[i] = { ...statuses[i], status: 'CHECKING_VALIDITY', message: 'Đang tra cứu hiệu lực & sửa đổi...' };
          emit();
          try {
            const validity = await this.checkDocumentValidity(savedDoc);
            savedDoc.validityStatus = validity.status;
            savedDoc.replacedBy = validity.replacedBy;
            savedDoc.amendedBy = validity.amendedBy;
            savedDoc.lastValidityCheck = validity;
            await this.putToIndexedDB(savedDoc);
          } catch {}
        }

        results.push(savedDoc);
        statuses[i] = {
          ...statuses[i],
          status: 'DONE',
          documentId: savedDoc.id,
          version: savedDoc.version || 1,
          isUpdate,
          message: isUpdate
            ? `Đã cập nhật phiên bản v${savedDoc.version} (${savedDoc.documentNumber})`
            : `Đã nạp mới (${savedDoc.documentNumber})`
        };
        emit();
      } catch (err: any) {
        statuses[i] = {
          ...statuses[i],
          status: 'ERROR',
          message: err?.message || 'Lỗi nạp tệp'
        };
        emit();
      }
    }

    return { results, statuses };
  }

  async importBundle(documents: LegalDocument[]): Promise<{ inserted: number; updated: number; documents: LegalDocument[] }> {
    const resp = await fetch('/api/legal-docs/import-bundle', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ documents })
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.error || 'Lỗi nhập gói Backup Kho Luật.');
    }
    const data = await resp.json();
    if (Array.isArray(data.documents)) {
      await this.saveAllToIndexedDB(data.documents);
    }
    return data;
  }
}

export const legalDatabaseService = new LegalDatabaseService();
