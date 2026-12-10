// Providers and services shown on the Professional Help and Pet Care pages.
// Booking pages look entries up here by id or slug.

export interface Provider {
  id: string;
  name: string;
  specialty: string;
  category: string;
  price: string;
  phone: string;
  availability: string;
}

export const PROFESSIONALS: Provider[] = [
  { id: '1', name: 'Dr. Priya Sharma', category: 'mental-health', specialty: 'Clinical Psychologist', price: '₹800/session', phone: '+91 98765 43210', availability: 'Available today' },
  { id: '2', name: 'Adv. Rajesh Kumar', category: 'legal', specialty: 'Criminal & Civil Law', price: '₹1200/consultation', phone: '+91 98765 43211', availability: 'Available tomorrow' },
  { id: '3', name: 'CA Sneha Patel', category: 'financial', specialty: 'Tax & Investment Planning', price: '₹1000/session', phone: '+91 98765 43212', availability: 'Available today' },
  { id: '4', name: 'Prof. Amit Singh', category: 'tutoring', specialty: 'Mathematics & Physics', price: '₹500/hour', phone: '+91 98765 43213', availability: 'Weekends only' },
];

export const VETS: Provider[] = [
  { id: '1', name: 'Dr. Meera Patel', category: 'vet', specialty: 'Small Animal Veterinarian', price: '₹500 onwards', phone: '+91 9876543210', availability: 'Available now' },
  { id: '2', name: 'Dr. Arjun Reddy', category: 'vet', specialty: 'Emergency Pet Care', price: '₹700 onwards', phone: '+91 9876543211', availability: '24/7 Emergency' },
  { id: '3', name: 'Dr. Kavya Singh', category: 'vet', specialty: 'Pet Surgery Specialist', price: '₹900 onwards', phone: '+91 9876543212', availability: 'Available today' },
];

export interface PetService { slug: string; title: string; price: string }

export const PET_SERVICES: PetService[] = [
  { slug: 'veterinary', title: 'Veterinary Care', price: '₹500 - ₹2000' },
  { slug: 'grooming', title: 'Pet Grooming', price: '₹300 - ₹800' },
  { slug: 'training', title: 'Pet Training', price: '₹200 - ₹500' },
  { slug: 'boarding', title: 'Pet Boarding', price: '₹400 - ₹1000/day' },
  { slug: 'transport', title: 'Pet Transportation', price: '₹200 - ₹500' },
  { slug: 'photography', title: 'Pet Photography', price: '₹800 - ₹2000' },
  { slug: 'basic-plan', title: 'Basic Care Package (monthly)', price: '₹999/month' },
  { slug: 'premium-plan', title: 'Premium Care Package (monthly)', price: '₹1999/month' },
  { slug: 'luxury-plan', title: 'Luxury Care Package (monthly)', price: '₹3499/month' },
];

// Category slugs used in URLs (/professional/legal, /legal-services ...).
export const CATEGORY_FROM_PATH: Record<string, string> = {
  'mental-health': 'mental-health', 'mental-health-services': 'mental-health',
  legal: 'legal', 'legal-services': 'legal',
  financial: 'financial', 'financial-services': 'financial',
  tutoring: 'tutoring', 'tutoring-services': 'tutoring',
};

export const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'];
