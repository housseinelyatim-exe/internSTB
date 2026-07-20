// These mirror the backend C# enums exactly (as const objects + unions,
// rather than TS `enum`, since this project's tsconfig has
// `erasableSyntaxOnly: true` and real enums emit runtime code). The backend
// has no JsonStringEnumConverter configured, so these serialize as raw
// integers over the wire.

export const Role = {
  Admin: 0,
  Department: 1,
  Intern: 2,
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const roleLabels: Record<Role, string> = {
  [Role.Admin]: "Administrateur",
  [Role.Department]: "Département",
  [Role.Intern]: "Stagiaire",
};

export const ProjectStatus = {
  Open: 0,
  Closed: 1,
} as const;
export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const ApplicationStatus = {
  Submitted: 0,
  Reviewed: 1,
  Accepted: 2,
  Rejected: 3,
} as const;
export type ApplicationStatus = (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const applicationStatusLabels: Record<ApplicationStatus, string> = {
  [ApplicationStatus.Submitted]: "Soumise",
  [ApplicationStatus.Reviewed]: "En cours d'examen",
  [ApplicationStatus.Accepted]: "Acceptée",
  [ApplicationStatus.Rejected]: "Refusée",
};

export const Gender = {
  Male: 0,
  Female: 1,
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const EducationLevel = {
  HighSchool: 0,
  Bachelor: 1,
  Master: 2,
  Engineering: 3,
  Doctorate: 4,
} as const;
export type EducationLevel = (typeof EducationLevel)[keyof typeof EducationLevel];

export const educationLevelLabels: Record<EducationLevel, string> = {
  [EducationLevel.HighSchool]: "Lycée",
  [EducationLevel.Bachelor]: "Licence",
  [EducationLevel.Master]: "Master",
  [EducationLevel.Engineering]: "Ingénierie",
  [EducationLevel.Doctorate]: "Doctorat",
};

// ---- Auth ----

export interface AuthResponse {
  token: string;
  email: string;
  role: Role;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role: Role;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ---- Internships ----

export interface InternshipResponse {
  id: string;
  departmentId: string;
  title: string;
  description: string;
  requiredSkills: string[];
  capacity: number;
  deadline: string;
  status: ProjectStatus;
  createdAt: string;
}

export interface CreateInternshipRequest {
  title: string;
  description: string;
  requiredSkills: string[];
  capacity: number;
  deadline: string;
}

export type UpdateInternshipRequest = CreateInternshipRequest;

// ---- Profile ----

export interface ProfileResponse {
  id: string;
  internId: string;
  fullName: string;
  gender?: Gender | null;
  nationalIdNumber?: string | null;
  passportNumber?: string | null;
  school: string;
  educationLevel: EducationLevel;
  skills: string[];
  cvUrl?: string | null;
  cvFileName?: string | null;
  profilePictureUrl?: string | null;
  updatedAt: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  gender: Gender;
  nationalIdNumber?: string | null;
  passportNumber?: string | null;
  school: string;
  educationLevel: EducationLevel;
  skills: string[];
}

// ---- Applications ----

export interface ApplicationResponse {
  id: string;
  internId: string;
  projectId: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt?: string | null;
  reviewerNote?: string | null;
}

export interface CreateApplicationRequest {
  projectId: string;
}

export interface UpdateApplicationStatusRequest {
  status: ApplicationStatus;
  reviewerNote?: string | null;
}

// ---- Recommendations (Python service, snake-case-free — already camelCase) ----

export interface RecommendationEntry {
  projectId: string;
  title: string;
  score: number;
}

export interface RecommendationsResponse {
  internId: string;
  recommendations: RecommendationEntry[];
}

// ---- Generic API error shape (controllers return `{ message }`) ----

export interface ApiErrorBody {
  message?: string;
}
