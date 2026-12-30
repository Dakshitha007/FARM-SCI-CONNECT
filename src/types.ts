export type UserRole = 'farmer' | 'extension' | 'researcher' | 'admin';

export type LanguageCode = 'en' | 'ta' | 'te' | 'hi';

export type VerificationStatus =
  | 'Pending Review'
  | 'More Information Required'
  | 'Verified'
  | 'Rejected';

export type ObservationCategory =
  | 'Crop growth and performance'
  | 'Pest incidence'
  | 'Disease symptoms'
  | 'Soil conditions'
  | 'Water availability'
  | 'Weather changes'
  | 'Unusual agricultural phenomena'
  | 'Local agricultural practices';

export type InnovationCategory =
  | 'Locally developed agricultural implements'
  | 'Low-cost technologies'
  | 'Traditional pest-management practices'
  | 'Water conservation techniques'
  | 'Seed preservation methods'
  | 'Innovative crop-management practices';

export interface UserProfile {
  id: string;
  fullName: string;
  mobile: string;
  email?: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  preferredLanguage: LanguageCode;
  cropsCultivated: string[];
  role: UserRole;
  institution?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface FieldObservation {
  id: string;
  userId: string;
  authorName: string;
  cropName: string;
  cropVariety: string;
  village: string;
  mandal: string;
  district: string;
  state: string;
  observationDate: string;
  growthStage: string;
  category: ObservationCategory;
  description: string;
  photoUrl?: string;
  approxLat: number;
  approxLng: number;
  exactLat?: number;
  exactLng?: number;
  shareExactLocation: boolean;
  status: VerificationStatus;
  reviewerId?: string;
  reviewerName?: string;
  reviewDate?: string;
  expertComment?: string;
  advisoryNote?: string;
  challengeId?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface PestReport {
  id: string;
  userId: string;
  authorName: string;
  cropAffected: string;
  symptoms: string;
  observationDate: string;
  affectedAreaAcres: number;
  village: string;
  mandal: string;
  district: string;
  state: string;
  photoUrl?: string;
  approxLat: number;
  approxLng: number;
  status: VerificationStatus;
  confirmedClassification?: string;
  reviewerId?: string;
  reviewerName?: string;
  reviewDate?: string;
  expertComment?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface TraditionalSeed {
  id: string;
  userId: string;
  authorName: string;
  localVarietyName: string;
  cropSpecies: string;
  village: string;
  district: string;
  state: string;
  seedSource: string;
  specialCharacteristics: string;
  droughtFloodTolerance: string;
  traditionalUses: string;
  cultivationPractices: string;
  farmerExperiences: string;
  photoUrl?: string;
  approxLat: number;
  approxLng: number;
  status: VerificationStatus;
  reviewerName?: string;
  reviewDate?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface InnovationComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt: string;
}

export interface FarmerInnovation {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  category: InnovationCategory;
  problemAddressed: string;
  description: string;
  materialsRequired: string;
  estimatedCostInr: number;
  benefitsObserved: string;
  photoUrl?: string;
  village: string;
  district: string;
  state: string;
  approxLat: number;
  approxLng: number;
  status: VerificationStatus | 'Promising Innovation';
  reviewerName?: string;
  reviewDate?: string;
  comments: InnovationComment[];
  createdAt: string;
  isSample?: boolean;
}

export interface WeatherLog {
  id: string;
  userId: string;
  authorName: string;
  sourceType: 'farmer_reported' | 'official_station';
  village: string;
  district: string;
  state: string;
  observationDate: string;
  rainfallMm: number;
  temperatureC: number;
  condition: 'Normal' | 'Drought stress' | 'Flooding / Waterlogging' | 'Unusual weather event';
  cropDamageNotes: string;
  approxLat: number;
  approxLng: number;
  createdAt: string;
  isSample?: boolean;
}

export interface ResearchChallenge {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorInstitution: string;
  title: string;
  question: string;
  targetCrops: string[];
  targetRegion: string;
  status: 'Open' | 'Analysis in Progress' | 'Findings Published';
  findingsSummary: string;
  participantIds: string[];
  submissionCount: number;
  createdAt: string;
  isSample?: boolean;
}

export interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  moderated: boolean;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  type:
    | 'Verified Observation'
    | 'Farmer Innovation'
    | 'Traditional Practice'
    | 'Research Finding'
    | 'Expert Recommendation'
    | 'Success Story';
  title: string;
  summary: string;
  village: string;
  district: string;
  moderatedStatus: 'Approved' | 'Flagged' | 'Pending';
  comments: CommunityComment[];
  createdAt: string;
  isSample?: boolean;
}

export interface ExportAuditLog {
  id: string;
  userId: string;
  userName: string;
  datasetType: string;
  recordCount: number;
  consentConfirmed: boolean;
  exportedAt: string;
}

export interface OfflineDraft {
  localId: string;
  kind: 'observation' | 'pest' | 'seed' | 'innovation' | 'weather';
  title: string;
  payload: Record<string, unknown>;
  updatedAt: string;
  queuedForSync: boolean;
}
