import { apiClient } from "./admin.service";

export interface VigneronDuMois {
  _id: string;
  heading: string;
  paragraph: string;
  imageUrl: string;
  buttonLabel: string;
  buttonUrl: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpsertVigneronDuMoisDto {
  heading?: string;
  paragraph?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  isActive?: boolean;
}

class VigneronDuMoisService {
  async getActive(): Promise<VigneronDuMois | null> {
    const response = await apiClient.get<VigneronDuMois | null>("/vigneron-du-mois/active");
    return response.data;
  }

  async getAdmin(): Promise<VigneronDuMois> {
    const response = await apiClient.get<VigneronDuMois>("/vigneron-du-mois/admin");
    return response.data;
  }

  async upsert(data: UpsertVigneronDuMoisDto): Promise<VigneronDuMois> {
    const response = await apiClient.put<VigneronDuMois>("/vigneron-du-mois/admin", data);
    return response.data;
  }

  async uploadImage(file: File): Promise<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append("file", file);
    const response = await apiClient.post<{ imageUrl: string }>(
      "/vigneron-du-mois/admin/image",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return response.data;
  }

  async deleteImage(): Promise<void> {
    await apiClient.delete("/vigneron-du-mois/admin/image");
  }
}

export const vigneronDuMoisService = new VigneronDuMoisService();
