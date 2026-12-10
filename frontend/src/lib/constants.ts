import { Car, Flame, HeartPulse, ShieldAlert, Users, Siren, LucideIcon } from 'lucide-react';
import type { Domain, RequestStatus } from './types';

export const DOMAINS: { id: Domain; label: string; short: string; icon: LucideIcon; color: string; bg: string }[] = [
  { id: 'medical', label: 'Medical emergency', short: 'Medical', icon: HeartPulse, color: 'text-rose-600', bg: 'bg-rose-100' },
  { id: 'accident', label: 'Road accident', short: 'Accident', icon: Car, color: 'text-orange-600', bg: 'bg-orange-100' },
  { id: 'fire', label: 'Fire', short: 'Fire', icon: Flame, color: 'text-red-600', bg: 'bg-red-100' },
  { id: 'womenSafety', label: 'Women safety', short: 'Women safety', icon: ShieldAlert, color: 'text-purple-600', bg: 'bg-purple-100' },
  { id: 'elderly', label: 'Elderly assistance', short: 'Elderly', icon: Users, color: 'text-blue-600', bg: 'bg-blue-100' },
  { id: 'other', label: 'Other emergency', short: 'Other', icon: Siren, color: 'text-slate-600', bg: 'bg-slate-100' },
];

export const domainInfo = (d?: string) => DOMAINS.find(x => x.id === d) || DOMAINS[DOMAINS.length - 1];

// Skills a volunteer can pick (same ids as emergency domains, minus "other").
export const VOLUNTEER_SKILLS = DOMAINS.filter(d => d.id !== 'other');

export const SEVERITIES = [
  { id: 'low', label: 'Low', hint: 'Help needed, not life-threatening', cls: 'bg-amber-50 border-amber-300 text-amber-800' },
  { id: 'medium', label: 'Medium', hint: 'Urgent, someone may get hurt', cls: 'bg-orange-50 border-orange-300 text-orange-800' },
  { id: 'high', label: 'High', hint: 'Life at risk right now', cls: 'bg-red-50 border-red-400 text-red-800' },
] as const;

export const STATUS_META: Record<RequestStatus | string, { label: string; cls: string; dot: string }> = {
  pending: { label: 'Finding volunteer', cls: 'bg-amber-100 text-amber-800 border-amber-200', dot: 'bg-amber-500' },
  accepted: { label: 'Volunteer on the way', cls: 'bg-blue-100 text-blue-800 border-blue-200', dot: 'bg-blue-500' },
  inProgress: { label: 'Help on scene', cls: 'bg-indigo-100 text-indigo-800 border-indigo-200', dot: 'bg-indigo-500' },
  completed: { label: 'Resolved', cls: 'bg-green-100 text-green-800 border-green-200', dot: 'bg-green-500' },
  cancelled: { label: 'Cancelled', cls: 'bg-gray-100 text-gray-700 border-gray-200', dot: 'bg-gray-400' },
  escalated: { label: 'Escalated', cls: 'bg-red-100 text-red-800 border-red-200', dot: 'bg-red-500' },
  matching: { label: 'Matching', cls: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' },
};

export const OPEN_STATUSES: RequestStatus[] = ['pending', 'accepted', 'inProgress', 'escalated'];

export const HELPLINES = [
  { name: 'Emergency', number: '112' },
  { name: 'Ambulance', number: '108' },
  { name: 'Police', number: '100' },
  { name: 'Fire', number: '101' },
  { name: 'Women helpline', number: '1091' },
];
