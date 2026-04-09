export type Role = 
  | 'Project Manager'
  | 'Team Manager'
  | 'Researcher'
  | 'Writer'
  | 'Editor'
  | 'Graphics Designer'
  | 'Ethics Reviewer';

export interface AgentMetadata {
  roleDescription: string;
  model: string;
  temperature: number;
  systemPrompt: string;
  input: string;
  output: string;
}

export interface AgentResponse {
  role: Role;
  content: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  metadata: AgentMetadata;
}

export interface ProjectBrief {
  companyName: string;
  position: string;
  lastWorkingDay: string;
  reason: string;
  tone: 'professional' | 'friendly' | 'firm' | 'grateful';
  additionalDetails?: string;
}

export interface WorkflowState {
  view: 'pipeline' | 'testing' | 'diagram';
  currentStep: number;
  brief: ProjectBrief | null;
  history: AgentResponse[];
  finalLetter: string | null;
  waitingForUser?: boolean;
  userResponse?: string;
}
