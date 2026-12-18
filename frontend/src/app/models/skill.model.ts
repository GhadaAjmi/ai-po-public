export enum SkillCategory {
  FRONTEND = 'FRONTEND',
  BACKEND = 'BACKEND',
  DATABASE = 'DATABASE',
  DEVOPS = 'DEVOPS',
  AI = 'AI',
  AGILE = 'AGILE',
  TESTING = 'TESTING',
  CLOUD = 'CLOUD',
  OTHER = 'OTHER'
}

export interface Skill {
  id?: number;

  name: string;

  category: SkillCategory;

  created_at?: string;

  updated_at?: string;
}


export interface UserSkill {

  id: number;

  user: number;

  user_name: string;

  skill: number;

  skill_name: string;

  level: string;

  years_of_experience: number;

  certified: boolean;

  created_at: string;

  updated_at: string;

}