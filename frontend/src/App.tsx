import { BrowserRouter as Router, Navigate, Routes, Route, useParams } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { AuthProvider } from '@/lib/auth';
import ProtectedRoute from '@/components/ProtectedRoute';
import Index from '@/pages/Index';
import Home from '@/pages/Home';
import Services from '@/pages/Services';
import EmergencyHelp from '@/pages/EmergencyHelp';
import TrackRequest from '@/pages/TrackRequest';
import ProfessionalHelp from '@/pages/ProfessionalHelp';
import BookConsultation from '@/pages/BookConsultation';
import PetCare from '@/pages/PetCare';
import About from '@/pages/About';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import VolunteerDashboard from '@/pages/VolunteerDashboard';
import HelpseekerDashboard from '@/pages/HelpseekerDashboard';
import AdminDashboard from '@/pages/AdminDashboard';
import Profile from '@/pages/Profile';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';
import WomenSafety from '@/pages/WomenSafety';
import AnimalRescue from '@/pages/AnimalRescue';
import PetCareServices from '@/pages/PetCareServices';

// Old links like /emergency/women-safety open the SOS form for that type,
// except women safety which has its own information page.
function EmergencyAlias() {
  const { type } = useParams();
  if (type === 'women-safety') return <Navigate to="/women-safety" replace />;
  return <EmergencyHelp />;
}

// Pet-care sub-links: reports go to Animal Rescue, the rest to Pet Care Services.
function PetCareAlias() {
  const { sub = '' } = useParams();
  return ['emergency-report', 'abuse-report', 'emergency-vet'].includes(sub) ? <AnimalRescue /> : <PetCareServices />;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/home" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/emergency-help" element={<EmergencyHelp />} />
            <Route path="/emergency/:type" element={<EmergencyAlias />} />
            <Route path="/track/:id" element={<ProtectedRoute><TrackRequest /></ProtectedRoute>} />
            <Route path="/professional-help" element={<ProfessionalHelp />} />
            <Route path="/professional/:type" element={<ProfessionalHelp />} />
            <Route path="/book-consultation" element={<BookConsultation />} />
            <Route path="/petcare" element={<PetCare />} />
            <Route path="/petcare/rescue" element={<AnimalRescue />} />
            <Route path="/petcare/services" element={<PetCareServices />} />
            <Route path="/petcare/:sub" element={<PetCareAlias />} />
            <Route path="/about" element={<About />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/volunteer-dashboard" element={<ProtectedRoute roles={['volunteer']}><VolunteerDashboard /></ProtectedRoute>} />
            <Route path="/helpseeker-dashboard" element={<ProtectedRoute roles={['helpSeeker']}><HelpseekerDashboard /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

            {/* Service pages */}
            <Route path="/women-safety" element={<WomenSafety />} />
            <Route path="/animal-rescue" element={<AnimalRescue />} />
            <Route path="/pet-care-services" element={<PetCareServices />} />
            <Route path="/accident-help" element={<Navigate to="/emergency-help?type=accident" replace />} />
            <Route path="/fire-emergency" element={<Navigate to="/emergency-help?type=fire" replace />} />
            <Route path="/mental-health-services" element={<ProfessionalHelp />} />
            <Route path="/legal-services" element={<ProfessionalHelp />} />
            <Route path="/financial-services" element={<ProfessionalHelp />} />
            <Route path="/tutoring-services" element={<ProfessionalHelp />} />
            <Route path="/veterinary-services" element={<PetCareServices />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
          <Toaster />
          <Sonner position="top-center" richColors closeButton />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
