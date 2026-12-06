import axios from 'axios';
import { apiClient } from './admin.service';

// Types for contact form
export interface ContactFormData {
  firstName: string;
  lastName: string;
  email: string;
  domainName: string;
}

export interface ContactFormResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    domainName: string;
    role: string;
    accountStatus: string;
    createdAt: string;
    updatedAt: string;
  };
}

// Types for user login
export interface UserLoginRequest {
  email: string;
  password: string;
}

export interface UserSubscription {
  _id: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  subscriptionType?: 'plateforme' | 'outil';
  notes?: string;
  adminId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  cancelledById?: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  domainName: string;
  accountStatus: string;
  mustChangePassword: boolean;
  subscription?: UserSubscription;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
  firstLoginAt?: string;
}

export interface UserLoginUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  domainName: string;
  mustChangePassword: boolean;
  firstLogin: boolean;
}

export interface UserLoginResponse {
  success: boolean;
  message: string;
  data: {
    requiresTwoFactor?: boolean;
    challengeId?: string;
    user?: UserLoginUser;
  };
}

export interface VerifyLogin2faRequest {
  challengeId: string;
  code: string;
}

export interface ResendLogin2faRequest {
  challengeId: string;
}

export interface UserProfileResponse {
  success: boolean;
  message: string;
  data: UserProfile;
}

// Types for change password
export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordResponse {
  success: boolean;
  message: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  success: boolean;
  message: string;
}

export interface ApiError {
  success: boolean;
  message: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
  statusCode: number;
}

// Types for domain profile
export interface DomainService {
  _id: string;
  serviceName: string;
  serviceDescription: string;
  numberOfPeople: string;
  pricePerPerson: number;
  pricePerChild?: number;
  priceTiersEnabled?: boolean;
  priceTiers?: Array<{ upTo: number; pricePerPerson: number }>;
  timeOfServiceInMinutes: number;
  numberOfWinesTasted: number;
  languagesOffered: string[];
  category?: string;
  serviceBannerUrl?: string;
  isActive: boolean;
  visibleOnPlatform?: boolean;
  stripeEnabled?: boolean;
  depositEnabled?: boolean;
  depositPercent?: number | null;
  // New booking settings fields
  bookingRestrictionActive?: boolean;
  bookingRestrictionTime?: string;
  multipleBookings?: boolean;
  bloqueCreneau?: boolean;
  hasCustomAvailability?: boolean;
  dateAvailability?: Array<{
    date: Date;
    enabled: boolean;
    morningEnabled: boolean;
    morningFrom: string;
    morningTo: string;
    afternoonEnabled: boolean;
    afternoonFrom: string;
    afternoonTo: string;
  }>;
}

export interface DomainProfile {
  _id: string;
  userId: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    domainName: string;
  };
  domainDescription?: string;
  domainType?: string;
  domainTag?: string;
  colorCode?: string;
  domainProfilePictureUrl?: string;
  domainLogoUrl?: string;
  cepages?: string[];
  couleurs?: string[];
  languages?: string[];
  informationsPratiques?: string[];
  classifications?: string[];
  openingHours?: Record<string, string[]> | null;
  services: DomainService[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrUpdateDomainProfileRequest {
  domainName?: string;
  domainDescription?: string;
  domainType?: string;
  domainTag?: string;
  domainColor?: string;
  cepages?: string[];
  couleurs?: string[];
  languages?: string[];
  informationsPratiques?: string[];
  classifications?: string[];
  openingHours?: Record<string, string[]>;
}

export interface DomainProfileResponse {
  success: boolean;
  message: string;
  data: {
    domainProfile: DomainProfile;
    isNew: boolean;
  };
}

export interface GetDomainProfileResponse {
  success: boolean;
  message: string;
  data: DomainProfile | null;
}

// Types for dashboard analytics
export interface NextReservation {
  bookingTime: string;
  bookingDate: string;
  participantsAdults: number;
  participantsEnfants: number;
  eventName: string;
  customerEmail: string;
  phoneNo: string;
  domainName?: string | null;
}

export interface BookingChartPoint {
  label: string;
  count: number;
}

/** @deprecated Use BookingChartPoint */
export type MonthlyBookingCount = BookingChartPoint;

export type DashboardPeriod = 'week' | 'month' | 'year';

export interface DashboardAnalytics {
  period?: DashboardPeriod;
  reservations: number;
  reservationsThisMonth?: number;
  visitors: number;
  conversionRate: number;
  turnover: number;
  bookingChart: BookingChartPoint[];
  /** @deprecated Use bookingChart */
  bookingsByMonth?: BookingChartPoint[];
  nextReservations: NextReservation[];
}

export interface DashboardAnalyticsResponse {
  success: boolean;
  message: string;
  data: DashboardAnalytics;
}

// Types for support tickets
export interface CreateSupportTicketRequest {
  subject: string;
  message: string;
}

export interface SupportTicket {
  _id: string;
  userId: string;
  subject: string;
  message: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'closed';
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupportTicketResponse {
  success: boolean;
  message: string;
  data: SupportTicket;
}

export interface GetSupportTicketsResponse {
  success: boolean;
  message: string;
  data: SupportTicket[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalTickets: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

class UserService {
  /**
   * Submit contact form
   * @param contactData - Contact form data
   * @returns Promise with submission response
   */
  async submitContactForm(contactData: ContactFormData): Promise<ContactFormResponse> {
    try {
      const response = await apiClient.post<ContactFormResponse>('/users/contact', contactData);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * User login
   * @param credentials - User login credentials
   * @returns Promise with login response
   */
  async login(credentials: UserLoginRequest): Promise<UserLoginResponse> {
    try {
      const response = await apiClient.post<UserLoginResponse>('/users/login', credentials);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  async verifyLogin2fa(payload: VerifyLogin2faRequest): Promise<UserLoginResponse> {
    try {
      const response = await apiClient.post<UserLoginResponse>('/users/login/verify-2fa', payload);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  async resendLogin2fa(payload: ResendLogin2faRequest): Promise<UserLoginResponse> {
    try {
      const response = await apiClient.post<UserLoginResponse>('/users/login/resend-2fa', payload);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get current user profile (requires user authentication)
   * @returns Promise with user profile
   */
  async getProfile(): Promise<UserProfileResponse> {
    try {
      const response = await apiClient.get<UserProfileResponse>('/users/me');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * User logout
   * @returns Promise with logout confirmation
   */
  async logout(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.post('/users/logout');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Change user password
   * @param passwordData - Current and new password data
   * @returns Promise with change password response
   */
  async changePassword(passwordData: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    try {
      console.log('UserService: Sending change password request');
      const response = await apiClient.post<ChangePasswordResponse>('/users/change-password', passwordData);
      console.log('UserService: Change password response:', response.data);
      return response.data;
    } catch (error) {
      console.error('UserService: Change password error:', error);
      if (axios.isAxiosError(error) && error.response) {
        console.error('UserService: Error response data:', error.response.data);
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Request password reset
   * @param data - Email address
   * @returns Promise with response message
   */
  async forgotPassword(data: ForgotPasswordRequest): Promise<ForgotPasswordResponse> {
    try {
      const response = await apiClient.post<ForgotPasswordResponse>('/users/forgot-password', data);
      return response.data;
    } catch (error) {
      console.error('UserService: Forgot password error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Reset password with token
   * @param data - Token and new password
   * @returns Promise with response message
   */
  async resetPassword(data: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    try {
      const response = await apiClient.post<ResetPasswordResponse>('/users/reset-password', data);
      return response.data;
    } catch (error) {
      console.error('UserService: Reset password error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Create or update domain profile with file uploads
   * @param domainProfileData - Domain profile data
   * @param files - Optional files for profile picture and logo
   * @returns Promise with domain profile response
   */
  async createOrUpdateDomainProfile(
    domainProfileData: CreateOrUpdateDomainProfileRequest,
    files?: {
      domainProfilePicture?: File;
      domainLogo?: File;
    }
  ): Promise<DomainProfileResponse> {
    try {
      const formData = new FormData();
      
      // Add form fields (arrays as key[], objects as JSON)
      Object.entries(domainProfileData).forEach(([key, value]) => {
        if (value === undefined || value === null) return;
        if (Array.isArray(value)) {
          value.forEach((item) => formData.append(`${key}[]`, String(item)));
          // Ensure empty arrays still register as present for optional clears
          if (value.length === 0) {
            formData.append(key, '');
          }
          return;
        }
        if (typeof value === 'object') {
          formData.append(key, JSON.stringify(value));
          return;
        }
        formData.append(key, String(value));
      });

      // Add files if provided
      if (files?.domainProfilePicture) {
        formData.append('domainProfilePicture', files.domainProfilePicture);
      }
      if (files?.domainLogo) {
        formData.append('domainLogo', files.domainLogo);
      }

      const response = await apiClient.post<DomainProfileResponse>(
        '/domain-profile/create-or-update',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('UserService: Create/update domain profile error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get current user's domain profile
   * @returns Promise with domain profile data
   */
  async getDomainProfile(): Promise<GetDomainProfileResponse> {
    try {
      const response = await apiClient.get<GetDomainProfileResponse>('/domain-profile/me');
      return response.data;
    } catch (error) {
      console.error('UserService: Get domain profile error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Add a new service to domain profile
   * @param serviceData - Service data to add
   * @param serviceBanner - Optional service banner file
   * @returns Promise with service response
   */
  async addService(
    serviceData: Omit<DomainService, '_id'>,
    serviceBanner?: File
  ): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const formData = new FormData();
      
      // Add form fields
      Object.entries(serviceData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (key === 'priceTiers' && Array.isArray(value)) {
            formData.append(key, JSON.stringify(value));
          } else if (Array.isArray(value)) {
            // Handle arrays (like languagesOffered)
            value.forEach((item) => formData.append(`${key}[]`, String(item)));
          } else if (typeof value === 'boolean') {
            formData.append(key, value ? 'true' : 'false');
          } else {
            formData.append(key, String(value));
          }
        }
      });

      // Add service banner file if provided
      if (serviceBanner) {
        formData.append('serviceBanner', serviceBanner);
      }

      const response = await apiClient.post('/domain-profile/services/add', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('UserService: Add service error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get all services for current user's domain profile
   * @returns Promise with services array
   */
  async getServices(): Promise<{ success: boolean; message: string; data: DomainService[] }> {
    try {
      const response = await apiClient.get('/domain-profile/services');
      return response.data;
    } catch (error) {
      console.error('UserService: Get services error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Update a service by index
   * @param serviceIndex - Index of the service to update
   * @param serviceData - Updated service data
   * @param serviceBanner - Optional service banner file
   * @returns Promise with updated service response
   */
  async updateService(
    serviceIndex: number, 
    serviceData: Partial<DomainService>,
    serviceBanner?: File
  ): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const formData = new FormData();
      
      // Add form fields
      Object.entries(serviceData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (key === 'priceTiers' && Array.isArray(value)) {
            formData.append(key, JSON.stringify(value));
          } else if (Array.isArray(value)) {
            // Handle arrays (like languagesOffered)
            value.forEach((item) => formData.append(`${key}[]`, String(item)));
          } else if (typeof value === 'boolean') {
            formData.append(key, value ? 'true' : 'false');
          } else {
            formData.append(key, String(value));
          }
        }
      });

      // Add service banner file if provided
      if (serviceBanner) {
        formData.append('serviceBanner', serviceBanner);
      }

      const response = await apiClient.put(`/domain-profile/services/${serviceIndex}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('UserService: Update service error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Delete a service by index
   * @param serviceIndex - Index of the service to delete
   * @returns Promise with delete confirmation
   */
  async deleteService(serviceIndex: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await apiClient.delete(`/domain-profile/services/${serviceIndex}`);
      return response.data;
    } catch (error) {
      console.error('UserService: Delete service error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Toggle service active status by index
   * @param serviceIndex - Index of the service to toggle
   * @returns Promise with updated service response
   */
  async toggleServiceActive(serviceIndex: number): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await apiClient.put(`/domain-profile/services/${serviceIndex}/toggle-active`);
      return response.data;
    } catch (error) {
      console.error('UserService: Toggle service active error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  async toggleServicePlatformVisibility(serviceIndex: number): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await apiClient.put(
        `/domain-profile/services/${serviceIndex}/toggle-platform-visibility`,
      );
      return response.data;
    } catch (error) {
      console.error('UserService: Toggle service platform visibility error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Update service booking settings
   * @param serviceId - Service ID
   * @param bookingSettings - Booking settings to update
   * @returns Promise with updated service response
   */
  async updateServiceBookingSettings(
    serviceId: string, 
    bookingSettings: {
      bookingRestrictionActive?: boolean;
      bookingRestrictionTime?: string;
      multipleBookings?: boolean;
      bloqueCreneau?: boolean;
      hasCustomAvailability?: boolean;
      stripeEnabled?: boolean;
      depositEnabled?: boolean;
      depositPercent?: number | null;
      dateAvailability?: Array<{
        date: string;
        enabled: boolean;
        morningEnabled?: boolean;
        morningFrom?: string;
        morningTo?: string;
        afternoonEnabled?: boolean;
        afternoonFrom?: string;
        afternoonTo?: string;
      }>;
    }
  ): Promise<{ success: boolean; message: string; data: any }> {
    try {
      const response = await apiClient.put(`/domain-profile/services/${serviceId}/booking-settings`, bookingSettings);
      return response.data;
    } catch (error) {
      console.error('UserService: Update service booking settings error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get user dashboard analytics
   * @returns Promise with dashboard analytics data
   */
  async getDashboardAnalytics(
    period: DashboardPeriod = 'year',
    bookingSources?: string[],
  ): Promise<DashboardAnalyticsResponse> {
    try {
      let url = `/dashboard-analytics/user?period=${encodeURIComponent(period)}`;
      if (bookingSources) {
        url += `&bookingSources=${encodeURIComponent(bookingSources.join(','))}`;
      }
      const response = await apiClient.get<DashboardAnalyticsResponse>(url);
      return response.data;
    } catch (error) {
      console.error('UserService: Get dashboard analytics error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Create a new support ticket
   * @param ticketData - Support ticket data
   * @returns Promise with created ticket response
   */
  async createSupportTicket(ticketData: CreateSupportTicketRequest): Promise<CreateSupportTicketResponse> {
    try {
      const response = await apiClient.post<CreateSupportTicketResponse>('/support-contact', ticketData);
      return response.data;
    } catch (error) {
      console.error('UserService: Create support ticket error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get user's support tickets
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   * @returns Promise with support tickets response
   */
  async getSupportTickets(page: number = 1, limit: number = 10): Promise<GetSupportTicketsResponse> {
    try {
      const response = await apiClient.get<GetSupportTicketsResponse>(`/support-contact/my-tickets?page=${page}&limit=${limit}`);
      return response.data;
    } catch (error) {
      console.error('UserService: Get support tickets error:', error);
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }
}

// Export singleton instance
export const userService = new UserService();
