import React from 'react';
import { Button } from '@/components/ui/button';
import { Siren } from 'lucide-react';

interface EmergencyButtonProps {
  onClick: () => void;
  className?: string;
}

const EmergencyButton: React.FC<EmergencyButtonProps> = ({ onClick, className = '' }) => (
  <Button onClick={onClick} size="lg" className={`h-14 rounded-2xl bg-red-600 px-7 text-base font-bold text-white shadow-glow hover:bg-red-700 ${className}`}>
    <span className="relative flex h-6 w-6 items-center justify-center">
      <span className="absolute inset-0 rounded-full bg-white/40 animate-ping-slow" />
      <Siren className="relative h-5 w-5" />
    </span>
    Get emergency help
  </Button>
);

export default EmergencyButton;
