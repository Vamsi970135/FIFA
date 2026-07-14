export interface Incident {
  id: string;
  title: string;
  description: string;
  category: 'security' | 'facility' | 'medical' | 'crowd' | 'transit' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  location: string;
  status: 'reported' | 'assigned' | 'in-progress' | 'resolved';
  reportedAt: string;
  assignedTo: string | null;
  aiGuideline: string | null;
}

export interface TransitLine {
  id: string;
  name: string;
  type: 'train' | 'shuttle' | 'bus' | 'subway';
  status: 'on-time' | 'delayed' | 'suspended' | 'crowded';
  delayMinutes: number;
  capacityPercentage: number;
  frequencyMinutes: number;
  nextArrival: string;
  incidents: string[];
}

export interface GateStatus {
  id: string;
  name: string;
  currentWaitTime: number;
  predictedWaitTime30m: number;
  predictedWaitTime60m: number;
  status: 'smooth' | 'moderate' | 'congested' | 'restricted';
  securityLanesActive: number;
  securityLanesTotal: number;
}

export interface CrowdPredictionPoint {
  time: string;
  gateALoad: number;
  gateBLoad: number;
  gateCLoad: number;
  gateDLoad: number;
  totalIncoming: number;
}

export interface Message {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
