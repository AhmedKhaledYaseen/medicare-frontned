export interface DoctorFilterParams {
  specialization?: string;
  search?: string;
  government?: string;
  area?: string;
  gender?: string;
  minFee?: string;
  maxFee?: string;
  minRating?: string;
  userLat?: string;
  userLng?: string;
  page?: number;
  pageSize?: number;
}

export function buildDoctorQueryString(params: DoctorFilterParams): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      qs.set(key, String(value));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : "";
}
