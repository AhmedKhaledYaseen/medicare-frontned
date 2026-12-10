export interface ServerEnv {
  apiBaseUrl: string;
  demoPatientPhone?: string;
  demoDoctorPhone?: string;
  demoPassword?: string;
}

export function getServerEnv(): ServerEnv {
  const rawBaseUrl = process.env.API_BASE_URL;
  if (rawBaseUrl !== undefined && rawBaseUrl.trim() === "") {
    throw new Error("API_BASE_URL must not be an empty string");
  }

  const apiBaseUrl = (rawBaseUrl ?? "http://localhost:5002").replace(/\/+$/, "");

  return {
    apiBaseUrl,
    demoPatientPhone: process.env.DEMO_PATIENT_PHONE?.trim() || undefined,
    demoDoctorPhone: process.env.DEMO_DOCTOR_PHONE?.trim() || undefined,
    demoPassword: process.env.DEMO_PASSWORD || undefined,
  };
}
