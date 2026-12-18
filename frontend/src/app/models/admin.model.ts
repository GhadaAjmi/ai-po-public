export interface Plan {
  id: number;
  name: string;
  price: string;
  max_users: number;
  max_projects: number;
  max_ai_requests: number;
}

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELED';

export interface Subscription {
  id: number;
  organization: number;
  plan: number;
  status: SubscriptionStatus;
  start_date: string;
  end_date: string | null;
}

export interface Organization {
  id: number;
  name: string;
  owner: number | null;
  created_at: string;
}

export type OrgMemberRole = 'PO' | 'SM' | 'DEV' | 'ADMIN';

export interface OrgMember {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  full_name: string;
  role: OrgMemberRole;
  is_active: boolean;
  avatar: string | null;
  created_at: string;
}
