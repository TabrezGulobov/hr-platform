export type UserRole = 'worker' | 'employer' | 'admin';

export interface UserProfile {
  id: string;
  role: UserRole;
  email: string;
  name: string;
  surname?: string;
  age?: number;
  city?: string;
  photoUrl?: string;
  bio?: string;
  isVerified?: boolean;
  isPremium?: boolean;
  rating?: number;
  ratingCount?: number;
  
  // Worker (Applicant) profile fields
  desiredPosition?: string;
  experience?: string;
  skills?: string[];
  education?: string;
  languages?: string[];
  salaryExpectation?: number;
  schedule?: string; // e.g. "Full-time", "Remote", etc.
  portfolioUrls?: string[];
  resumeFile?: {
    name: string;
    url: string; // Data URL or storage link
    uploadedAt: string;
  };
  portfolioFiles?: {
    name: string;
    url: string;
    type: string;
  }[];

  // Employer profile fields
  companyName?: string;
  logoUrl?: string;
  companyDescription?: string;
  industry?: string;
  employeesCount?: string;
  website?: string;
  address?: string;
  contacts?: string;
}

export type EmploymentType = 'full' | 'part' | 'project' | 'internship' | 'freelance';
export type WorkFormat = 'remote' | 'office' | 'hybrid';

export interface Vacancy {
  id: string;
  employerId: string;
  companyName: string;
  companyLogoUrl?: string;
  title: string;
  description: string;
  responsibilities: string;
  requirements: string;
  skills: string[];
  salaryFrom?: number;
  salaryTo?: number;
  currency: string;
  typeOfEmployment: EmploymentType;
  workFormat: WorkFormat;
  schedule?: string;
  city: string;
  experienceRequired: string; // e.g. "no", "1-3", "3-6", "6+"
  vacanciesCount: number;
  createdAt: string;
  isPremium?: boolean; // paid feature: elevated search rank
  isHighlighted?: boolean; // paid feature: visual highlight
  viewsCount?: number;
  applicationsCount?: number;
}

export type ApplicationStatus = 'sent' | 'viewed' | 'interview' | 'accepted' | 'rejected' | 'completed';

export interface Application {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  companyName: string;
  workerId: string;
  workerName: string;
  workerPosition: string;
  status: ApplicationStatus;
  coverLetter?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  fileUrl?: string;
  fileName?: string;
  fileType?: 'image' | 'pdf' | 'document' | 'audio';
  isRead: boolean;
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  workerId: string;
  employerId: string;
  workerName: string;
  employerName: string;
  workerPhoto?: string;
  employerLogo?: string;
  lastMessageText?: string;
  lastMessageAt?: string;
  unreadCount?: Record<string, number>; // key: userId, val: count
}

export interface UserReview {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  targetId: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface InterviewEvent {
  id: string;
  vacancyId: string;
  vacancyTitle: string;
  workerId: string;
  employerId: string;
  workerName: string;
  companyName: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  type: 'internal' | 'zoom' | 'google_meet';
  meetUrl?: string;
  notes?: string;
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'message' | 'application' | 'interview' | 'status' | 'call';
  isRead: boolean;
  createdAt: string;
  linkTo?: string; // path or tab to navigate
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  subject: string;
  message: string;
  status: 'open' | 'resolved' | 'closed';
  createdAt: string;
}
