import axios from "axios";
import { apiClient } from "./admin.service";

// Types for domain profile
export interface Service {
  _id: string;
  name: string;
  description: string;
  numberOfPeople: string;
  pricePerPerson: number;
  pricePerChild?: number;
  priceTiersEnabled?: boolean;
  priceTiers?: Array<{ upTo: number; pricePerPerson: number }>;
  timeOfServiceInMinutes: number;
  numberOfWinesTasted: number;
  languagesOffered: string[];
  serviceBannerUrl: string | null;
  isActive: boolean;
  visibleOnPlatform?: boolean;
  bookingRestrictionActive: boolean;
  bookingRestrictionTime: string;
  multipleBookings: boolean;
  bloqueCreneau?: boolean;
  hasCustomAvailability: boolean;
  dateAvailability: any[];
}

export interface DomainProfile {
  _id: string;
  slug?: string | null;
  userId: string;
  domainDescription: string;
  domainProfilePictureUrl: string | null;
  domainLogoUrl: string | null;
  mainImage?: string | null;
  colorCode: string;
  services: Service[];
  domainName: string;
  siteWeb: string | null;
  phone?: string | null;
  cepages?: string[];
  couleurs?: string[];
  languages?: string[];
  informationsPratiques?: string[];
  classifications?: string[];
  paymentMethods?: string[];
  prixMini?: number | null;
  prixMaxi?: number | null;
  openingHours?: Record<string, string[]> | null;
  createdAt: string;
  updatedAt: string;
  producer?: string;
  hasActiveSubscription?: boolean;
  staticExperienceId?: string;
}

export interface DomainLocation {
  domainLatitude: number | null;
  domainLongitude: number | null;
  address: string | null;
  city: string | null;
  codePostal: string | null;
}

export interface PublicDomainProfileResponse {
  success: boolean;
  message: string;
  data: {
    domainProfile: DomainProfile;
    location: DomainLocation;
  };
}

export interface PublicService {
  serviceId: string;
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
  serviceBannerUrl: string | null;
  isActive: boolean;
  visibleOnPlatform?: boolean;
  domain: {
    domainId: string;
    slug?: string | null;
    userId: string;
    domainName: string | null;
    domainDescription: string;
    colorCode: string;
    domainProfilePictureUrl: string | null;
    domainLogoUrl: string | null;
    location: {
      domainLatitude: number | null;
      domainLongitude: number | null;
      address: string | null;
      city: string | null;
      codePostal: string | null;
      region: string | null;
    };
  };
}

export interface PublicServicesResponse {
  success: boolean;
  message: string;
  data: {
    services: PublicService[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  };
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

class DomainProfileService {
  /**
   * Get public domain profile by ID
   * @param domainId - Domain profile ID
   * @returns Promise with domain profile and location data
   */
  async getPublicDomainProfile(domainId: string): Promise<PublicDomainProfileResponse> {
    try {
      const response = await apiClient.get<PublicDomainProfileResponse>(
        `/domain-profile/public/${domainId}`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  async getPublicStaticExperience(domainId: string): Promise<PublicDomainProfileResponse> {
    try {
      const response = await apiClient.get<PublicDomainProfileResponse>(
        `/static-experiences/public/${domainId}`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get public domain/experience profile by its SEO slug (dual DomainProfile/StaticExperience lookup)
   * @param slug - Domain profile slug
   * @returns Promise with domain profile and location data
   */
  async getPublicDomainProfileBySlug(slug: string): Promise<PublicDomainProfileResponse> {
    try {
      const response = await apiClient.get<PublicDomainProfileResponse>(
        `/domain-profile/public/by-slug/${slug}`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }

  /**
   * Get all public services with pagination
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   * @param categories - Optional array of category IDs to filter by
   * @returns Promise with services list and pagination data
   */
  async getAllPublicServices(page: number = 1, limit: number = 10, categories?: string[]): Promise<PublicServicesResponse> {
    try {
      let url = `/domain-profile/public/services/all?page=${page}&limit=${limit}`;
      if (categories && categories.length > 0) {
        url += `&categories=${categories.join(',')}`;
      }
      const response = await apiClient.get<PublicServicesResponse>(url);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw error.response.data as ApiError;
      }
      throw new Error('Network error occurred');
    }
  }
}

// Export singleton instance
export const domainProfileService = new DomainProfileService();
