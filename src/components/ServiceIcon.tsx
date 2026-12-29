import {
  Bug,
  Car,
  DoorOpen,
  Droplets,
  Flame,
  Hammer,
  Home,
  Layers,
  Paintbrush,
  Settings,
  ShieldAlert,
  Trees,
  Truck,
  Wrench,
  Zap,
} from "lucide-react";

interface ServiceIconProps {
  slug: string;
  className?: string;
}

export function ServiceIcon({ slug, className = "h-5 w-5" }: ServiceIconProps) {
  switch (slug) {
    case "hvac":
      return <Flame className={className} />;
    case "plumbing":
      return <Droplets className={className} />;
    case "electrical":
      return <Zap className={className} />;
    case "roofing":
      return <Home className={className} />;
    case "renovation":
      return <Hammer className={className} />;
    case "waterproofing":
      return <ShieldAlert className={className} />;
    case "windows-doors":
      return <DoorOpen className={className} />;
    case "exterior-concrete":
      return <Layers className={className} />;
    case "landscaping-snow":
      return <Trees className={className} />;
    case "painting-drywall":
      return <Paintbrush className={className} />;
    case "appliance-repair":
      return <Settings className={className} />;
    case "junk-removal":
      return <Truck className={className} />;
    case "handyman":
      return <Wrench className={className} />;
    case "garage-doors":
      return <Car className={className} />;
    case "pest-wildlife":
      return <Bug className={className} />;
    default:
      return <Home className={className} />;
  }
}
