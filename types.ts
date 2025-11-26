
export enum MessageRole {
  USER = 'user',
  MODEL = 'model'
}

export interface DualLayerResponse {
  thought: string;
  speech: string;
}

export interface GroupResponse extends DualLayerResponse {
  nextSpeakerId: string; // The ID of the character selected by AI to speak
}

export interface Message {
  id: string;
  role: MessageRole;
  characterId?: string; // Add this to know who spoke in a group chat
  content: string | DualLayerResponse; 
  timestamp: number;
  imageUrl?: string;
}

export interface Character {
  id: string;
  name: string;
  avatar: string;
  world: string;
  description: string;
  themeColor: string; 
  accentColor: string; 
  systemPrompt: string;
  openingLine: string;
  isNSFW?: boolean; // Flag for mature content
  age?: string; // New field
  height?: string; // New field
  bio?: string; // New field (History/Backstory)
}

export interface Room {
  id: string;
  name: string;
  description?: string; // Room Scenario / Location description
  memberIds: string[]; // List of character IDs in this room
  themeColor: string; // Room theme color
  isNSFW?: boolean; // Flag for mature content in the room
}

export interface UserProfile {
  name: string;
  bio: string; // User's persona/roleplay description
  avatar: string;
}

export interface ChatSession {
  characterId: string;
  messages: Message[];
}
