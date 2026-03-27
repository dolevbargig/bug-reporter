import { Report, CreateReportPayload } from '../types/Report';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async getReports(): Promise<Report[]> {
    return this.request<Report[]>('/api/reports');
  }

  // Fetches only the reports submitted by a specific user — server filters by email
  async getMyReports(email: string): Promise<Report[]> {
    return this.request<Report[]>(`/api/reports/my?email=${encodeURIComponent(email)}`);
  }

  async createReport(payload: CreateReportPayload, file?: File): Promise<Report> {
    // With a file: use FormData so the browser sets the multipart boundary automatically.
    // Without a file: plain JSON is simpler and avoids the overhead.
    if (file) {
      const formData = new FormData();
      (Object.entries(payload) as [string, string | undefined][]).forEach(([key, value]) => {
        if (value !== undefined) formData.append(key, value);
      });
      formData.append('attachment', file);

      const response = await fetch(`${this.baseUrl}/api/reports`, {
        method: 'POST',
        body: formData,
        // Do NOT set Content-Type — browser fills it in automatically with the multipart boundary
      });
      if (!response.ok) throw new Error(`API Error: ${response.status}`);
      return response.json();
    }

    // No file — plain JSON is fine
    return this.request<Report>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async checkStatus(email: string): Promise<{ status: string; reason?: string }> {
    return this.request('/api/check-status', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async setSeverity(id: string, severity: string): Promise<Report> {
    return this.request<Report>(`/api/reports/${id}/severity`, {
      method: 'POST',
      body: JSON.stringify({ severity }),
    });
  }

  async setStatus(id: string, status: 'NEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED'): Promise<Report> {
    return this.request<Report>(`/api/reports/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
  }

  async deleteReport(id: string): Promise<void> {
    await this.request(`/api/reports/${id}`, { method: 'DELETE' });
  }

  async getBlockedUsers(): Promise<{ email: string; reason: string | null }[]> {
    return this.request('/api/users/blocked');
  }

  async blockUser(email: string, reason?: string): Promise<{ success: boolean }> {
    return this.request('/api/users/block', {
      method: 'POST',
      body: JSON.stringify({ email, reason }),
    });
  }

  async unblockUser(email: string): Promise<{ success: boolean }> {
    return this.request(`/api/users/block/${encodeURIComponent(email)}`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
