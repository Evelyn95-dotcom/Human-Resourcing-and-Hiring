
export enum AppView {
  DASHBOARD = 'dashboard',
  LIVE_CHAT = 'live_chat',
  VISION = 'vision',
  CREATIVE = 'creative',
  RESEARCH = 'research'
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: GroundingSource[];
  image?: string;
}

export interface VideoStatus {
  id: string;
  status: 'pending' | 'completed' | 'failed';
  url?: string;
  prompt: string;
}
