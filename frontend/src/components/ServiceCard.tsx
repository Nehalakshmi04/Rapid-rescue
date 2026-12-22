import React from 'react';
import { ArrowRight, LucideIcon } from 'lucide-react';

interface ServiceCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  isEmergency?: boolean;
  isProfessional?: boolean;
  onClick: () => void;
}

const THEMES = {
  emergency: { tile: 'bg-red-600 text-white shadow-glow', blob: 'bg-red-50', action: 'text-red-600', label: 'Get help now' },
  professional: { tile: 'bg-blue-50 text-blue-600', blob: 'bg-blue-50', action: 'text-blue-600', label: 'Book a session' },
  pet: { tile: 'bg-green-50 text-green-600', blob: 'bg-green-50', action: 'text-green-700', label: 'Request help' },
};

/** A clickable service tile: icon, title, short text and an action link. */
const ServiceCard: React.FC<ServiceCardProps> = ({ title, description, icon: Icon, isEmergency = false, isProfessional = false, onClick }) => {
  const t = isEmergency ? THEMES.emergency : isProfessional ? THEMES.professional : THEMES.pet;
  return (
    <button type="button" onClick={onClick} className="rr-card rr-card-hover group relative flex h-full flex-col overflow-hidden p-6 text-left">
      <span className={`absolute -right-10 -top-10 h-28 w-28 rounded-full ${t.blob} transition-transform duration-500 group-hover:scale-150`} aria-hidden="true" />
      <span className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${t.tile}`}>
        <Icon className="h-6 w-6" />
      </span>
      <span className="relative mt-5 font-display text-lg font-bold text-ink">{title}</span>
      <span className="relative mt-1.5 flex-1 text-sm leading-relaxed text-slate-500">{description}</span>
      <span className={`relative mt-5 inline-flex items-center gap-1 text-sm font-semibold ${t.action}`}>
        {t.label} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </span>
    </button>
  );
};

export default ServiceCard;
