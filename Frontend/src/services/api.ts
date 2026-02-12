import axios from 'axios';

export interface Claim {
  id: number;
  claimId: string;
  submissionId: string;
  policyNumber: string;
  customerName: string;
  carrierName: string;
  policyName: string;
  createdDate: string;
  processedDate: string;
  status: 'Approved' | 'Rejected' | 'Needs Manual Review' | 'Processing' | 'Pending';
  reason: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  size: number;
}

const BASE_URL = 'http://localhost:8080';

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

// Response Interceptor for mapping common backend fields to frontend fields
axiosInstance.interceptors.response.use(
  (response) => {
    // If it's a paginated response, map the data items
    if (response.data && response.data.data && Array.isArray(response.data.data)) {
      response.data.data = response.data.data.map(mapBackendToFrontendClaim);
    }
    // If it's a single claim response
    else if (response.data && response.data.claimId) {
      response.data = mapBackendToFrontendClaim(response.data);
    }
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

function mapBackendToFrontendClaim(backend: any): Claim {
  const statusMap: Record<string, Claim['status']> = {
    'APPROVED': 'Approved',
    'REJECTED': 'Rejected',
    'MANUAL_REVIEW': 'Needs Manual Review',
    'PROCESSING': 'Processing',
    'PENDING': 'Pending',
    'SUBMITTED_TO_CARRIER': 'Processing',
    'CLOSED': 'Approved'
  };

  return {
    id: backend.id,
    claimId: backend.claimId,
    submissionId: backend.submissionId,
    policyNumber: backend.policyNumber,
    customerName: backend.patientName || 'Unknown',
    carrierName: backend.carrierName || 'N/A',
    policyName: backend.policyName || 'Standard Policy',
    createdDate: backend.createdAt,
    processedDate: backend.updatedAt,
    status: statusMap[backend.status] || 'Pending',
    reason: backend.rejectionReason || '',
  };
}

const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = reader.result?.toString().split(',')[1];
      resolve(base64String || '');
    };
    reader.onerror = (error) => reject(error);
  });
};

class ApiService {
  async fetchClaims(params?: { page?: number; size?: number; status?: string; searchTerm?: string }): Promise<PaginatedResponse<Claim>> {
    const response = await axiosInstance.get<PaginatedResponse<Claim>>('/api/claims', { params });
    return response.data;
  }

  async uploadClaim(claimForm: File, combinedDocument: File): Promise<Claim> {
    const claimFormBase64 = await fileToBase64(claimForm);
    const combinedDocBase64 = await fileToBase64(combinedDocument);

    const claimRequest = {
      submissionId: `SUB-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      documents: [
        {
          type: "CLAIM_FORM",
          filename: claimForm.name,
          base64Content: claimFormBase64
        },
        {
          type: "SUPPORTING_DOC",
          filename: combinedDocument.name,
          base64Content: combinedDocBase64
        }
      ]
    };

    const response = await axiosInstance.post<Claim>('/api/claims', claimRequest);
    return response.data;
  }

  async getClaimById(id: string | number): Promise<Claim> {
    const response = await axiosInstance.get<Claim>(`/api/claims/${id}`);
    return response.data;
  }

  async downloadClaimPDF(claimId: string | number): Promise<void> {
    try {
      const response = await axiosInstance.get(`/api/claims/${claimId}/export`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `claim-${claimId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      throw error;
    }
  }
}

export default new ApiService();
