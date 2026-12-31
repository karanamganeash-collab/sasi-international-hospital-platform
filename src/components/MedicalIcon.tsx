import {
  Activity,
  Ambulance,
  Baby,
  Bone,
  Brain,
  ClipboardCheck,
  Droplets,
  HeartPulse,
  Microscope,
  Pill,
  Scissors,
  ShieldPlus,
  Stethoscope,
  UserCheck,
  Utensils,
} from 'lucide-react';

export function MedicalIcon({ iconKey, className = 'w-5 h-5' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'bone':
      return <Bone className={className} />;
    case 'baby':
      return <Baby className={className} />;
    case 'stethoscope':
      return <Stethoscope className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'brain':
      return <Brain className={className} />;
    case 'user-check':
      return <UserCheck className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'microscope':
      return <Microscope className={className} />;
    case 'ambulance':
      return <Ambulance className={className} />;
    case 'pill':
      return <Pill className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'shield-plus':
      return <ShieldPlus className={className} />;
    case 'clipboard-check':
      return <ClipboardCheck className={className} />;
    default:
      return <ShieldPlus className={className} />;
  }
}
