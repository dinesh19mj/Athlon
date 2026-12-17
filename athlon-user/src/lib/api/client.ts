import { useAuthStore } from '../store/useAuthStore';

export class ApiError extends Error {
  public status: number;
  public data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export const fetchClient = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const isBrowser = typeof window !== 'undefined';
  const baseUrl = isBrowser ? '' : (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5050');
  const url = endpoint.startsWith('http') ? endpoint : `${baseUrl}${endpoint}`;

  // Extract identity and auth token from Zustand store
  const { token, userId, userUuid } = useAuthStore.getState();

  const headers: Record<string, string> = {
    ...options.headers as Record<string, string>,
  };

  const method = (options.method || 'GET').toUpperCase();

  const isFormData = typeof FormData !== 'undefined' && (options.body instanceof FormData || (options.body && options.body.constructor && options.body.constructor.name === 'FormData'));

  // Only set default Content-Type for request with a body and not FormData
  if (method !== 'GET' && method !== 'HEAD' && !isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (isFormData) {
    delete headers['Content-Type'];
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  if (userId) {
    const sId = String(userId).trim();
    if (/^\d+$/.test(sId)) {
      headers['X-User-Id'] = sId;
    } else if (/^[0-9a-fA-F-]{36}$/.test(sId) && !headers['X-User-Uuid']) {
      headers['X-User-Uuid'] = sId;
    }
  }

  if (userUuid) {
    const sUuid = String(userUuid).trim();
    if (sUuid !== 'null' && sUuid !== 'undefined' && sUuid.length > 0) {
      headers['X-User-Uuid'] = sUuid;
    }
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      let errorData;
      const textData = await response.text();
      try {
        errorData = textData ? JSON.parse(textData) : null;
      } catch (e) {
        errorData = textData;
      }
      const errMessage = typeof errorData?.message === 'string' ? errorData.message : '';
      const isReadOnlyWalletInit =
        url.includes('/api/identity/subscriptions/organizer/') &&
        errMessage.includes('cannot execute INSERT in a read-only transaction');
      const isExpectedMissingActiveSub =
        response.status === 404 &&
        url.includes('/api/identity/subscriptions/organizations/') &&
        url.endsWith('/active');
      if (!isReadOnlyWalletInit && !isExpectedMissingActiveSub) {
        console.error(`[API Error ${response.status}] ${method} ${url}:`, errorData || textData || response.statusText);
      }
      throw new ApiError(response.status, response.statusText, errorData);
    }

    // Some APIs might return empty responses for 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    const textData = await response.text();
    if (!textData || !textData.trim()) {
      return {} as T;
    }

    try {
      return JSON.parse(textData) as T;
    } catch {
      return { message: textData, data: textData } as unknown as T;
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Network or other fetch errors
    throw new Error(error instanceof Error ? error.message : 'An unknown error occurred');
  }
};

export const api = {
  get: <T>(endpoint: string, options?: RequestInit) => 
    fetchClient<T>(endpoint, { ...options, method: 'GET' }),
    
  post: <T>(endpoint: string, data: any, options?: RequestInit) => {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return fetchClient<T>(endpoint, { 
      ...options, 
      method: 'POST', 
      body: isFormData ? data : JSON.stringify(data) 
    });
  },
    
  put: <T>(endpoint: string, data: any, options?: RequestInit) => {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return fetchClient<T>(endpoint, { 
      ...options, 
      method: 'PUT', 
      body: isFormData ? data : JSON.stringify(data) 
    });
  },
    
  patch: <T>(endpoint: string, data: any, options?: RequestInit) => {
    const isFormData = typeof FormData !== 'undefined' && data instanceof FormData;
    return fetchClient<T>(endpoint, { 
      ...options, 
      method: 'PATCH', 
      body: isFormData ? data : JSON.stringify(data) 
    });
  },
    
  delete: <T>(endpoint: string, options?: RequestInit) => 
    fetchClient<T>(endpoint, { ...options, method: 'DELETE' }),
};
