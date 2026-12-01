import type { Category, ComplaintStatus, LanguageCode } from './i18n';

export interface ComplaintItem {
  id: string;
  phone: string | null;
  citizenName: string | null;
  language: string;
  transcript: string;
  location: string;
  category: Category;
  confidence: number;
  severity: number;
  severityReasons: string[];
  reportCount: number;
  department: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryItem {
  id: number;
  complaintId: string;
  status: ComplaintStatus;
  note: string;
  at: string;
}

export interface HealthResponse {
  ok: boolean;
  ai: 'local' | 'gemini';
  gemini: 'key not set' | 'ready';
}

export interface ClassifyResponse {
  category: Category;
  confidence: number;
  severityPreview: {
    score: number;
    level: 'Low' | 'Medium' | 'High' | 'Critical';
    reasons: string[];
  };
  matchedTerms: string[];
  languageGuess: LanguageCode;
  department: string;
}

export interface CreateComplaintResponse {
  id: string;
  category: Category;
  department: string;
  duplicateOf?: string;
  reportCount: number;
  severity: number;
  severityReasons: string[];
  status: ComplaintStatus;
  complaint: ComplaintItem;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health(): Promise<HealthResponse> {
    return requestJson('/api/health');
  },
  login(payload: {
    phone: string;
    otp: string;
    name?: string;
    area?: string;
    language: LanguageCode;
  }): Promise<{ ok: boolean; user: { role: 'citizen'; phone: string; name: string; area: string; language: LanguageCode } }> {
    return requestJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  officerLogin(payload: {
    email: string;
    password: string;
  }): Promise<{ ok: boolean; user: { role: 'officer'; email: string; name: string } }> {
    return requestJson('/api/auth/officer', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  classify(text: string, language: LanguageCode): Promise<ClassifyResponse> {
    return requestJson('/api/classify', {
      method: 'POST',
      body: JSON.stringify({ text, language }),
    });
  },
  createComplaint(payload: {
    phone?: string;
    citizenName?: string;
    language: LanguageCode;
    transcript: string;
    location: string;
    categoryOverride?: Category;
  }): Promise<CreateComplaintResponse> {
    return requestJson('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  listComplaints(params?: { phone?: string; status?: string }): Promise<{ complaints: ComplaintItem[] }> {
    const qs = new URLSearchParams();
    if (params?.phone) qs.set('phone', params.phone);
    if (params?.status) qs.set('status', params.status);
    const query = qs.toString();
    return requestJson(`/api/complaints${query ? `?${query}` : ''}`);
  },
  getComplaint(id: string): Promise<{ complaint: ComplaintItem; history: StatusHistoryItem[] }> {
    return requestJson(`/api/complaints/${encodeURIComponent(id)}`);
  },
  lookupStatus(idOrPhone: string): Promise<{
    mode: 'id' | 'phone';
    complaint: ComplaintItem;
    complaints?: ComplaintItem[];
    history: StatusHistoryItem[];
  }> {
    return requestJson(`/api/status/${encodeURIComponent(idOrPhone)}`);
  },
  updateStatus(
    id: string,
    status: ComplaintStatus,
    note?: string,
  ): Promise<{ complaint: ComplaintItem; history: StatusHistoryItem[] }> {
    return requestJson(`/api/complaints/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    });
  },
};
