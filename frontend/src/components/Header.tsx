import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Phone, User, Menu, LayoutDashboard, LogOut, Settings, ShieldCheck, Siren, CalendarCheck } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { homeFor, useAuth } from '@/lib/auth';
import NotificationBell from './NotificationBell';

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `font-medium transition-colors ${isActive ? 'text-red-600' : 'text-gray-700 hover:text-red-600'}`;

const ROLE_LABEL: Record<string, string> = {
  helpSeeker: 'Help seeker',
  volunteer: 'Volunteer',
  admin: 'Administrator',
  professional: 'Professional',
};

const Header = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashboardLabel = user?.userType === 'admin' ? 'Admin panel' : user?.userType === 'volunteer' ? 'Dashboard' : 'My requests';

  return (
    <header className="bg-white/95 backdrop-blur shadow-sm border-b border-red-100 sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 hover:opacity-90 transition-opacity">
            <div className="bg-gradient-to-r from-red-600 to-blue-600 p-2 rounded-lg">
              <Phone className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-red-600 to-blue-600 bg-clip-text text-transparent">
              Rapid Rescue
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden lg:flex items-center space-x-6">
            <NavLink to="/services" className={linkCls}>Services</NavLink>
            <NavLink to="/professional-help" className={linkCls}>Professional Help</NavLink>
            <NavLink to="/petcare" className={linkCls}>Pet Care</NavLink>
            {user && <NavLink to={homeFor(user)} className={linkCls}>{dashboardLabel}</NavLink>}
            <NavLink to="/about" className={linkCls}>About</NavLink>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {user?.userType !== 'volunteer' && user?.userType !== 'admin' && (
              <Button
                onClick={() => navigate('/emergency-help')}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold px-3 sm:px-4 rounded-full shadow-md shadow-red-200"
              >
                <Siren className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline">SOS</span>
              </Button>
            )}
            <Button
              onClick={() => window.open('tel:112', '_self')}
              variant="outline"
              className="hidden sm:inline-flex border-red-200 text-red-600 hover:bg-red-50 rounded-full font-semibold"
            >
              Call 112
            </Button>

            {user && <NotificationBell />}

            {!user ? (
              <div className="hidden md:flex space-x-2">
                <Button onClick={() => navigate('/login')} variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50">
                  Login
                </Button>
                <Button onClick={() => navigate('/signup')} className="bg-blue-600 hover:bg-blue-700 text-white">
                  Sign Up
                </Button>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="rounded-full px-3 bg-blue-50 border-blue-200 hover:bg-blue-100">
                    {user.userType === 'admin' ? <ShieldCheck className="h-4 w-4 sm:mr-2" /> : <User className="h-4 w-4 sm:mr-2" />}
                    <span className="hidden sm:inline max-w-[8rem] truncate">{user.name.split(' ')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white border shadow-lg w-56">
                  <DropdownMenuLabel>
                    <p className="font-semibold">{user.name}</p>
                    <p className="text-xs font-normal text-slate-500">{ROLE_LABEL[user.userType]}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate(homeFor(user))} className="cursor-pointer">
                    <LayoutDashboard className="h-4 w-4 mr-2" />
                    {dashboardLabel}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/profile')} className="cursor-pointer">
                    <User className="h-4 w-4 mr-2" />
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/bookings')} className="cursor-pointer">
                    <CalendarCheck className="h-4 w-4 mr-2" />
                    My bookings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')} className="cursor-pointer">
                    <Settings className="h-4 w-4 mr-2" />
                    Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600">
                    <LogOut className="h-4 w-4 mr-2" />
                    Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Mobile Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild className="lg:hidden">
                <Button variant="outline" size="icon" aria-label="Menu">
                  <Menu className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white border shadow-lg w-48">
                <DropdownMenuItem onClick={() => navigate('/services')}>Services</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/professional-help')}>Professional Help</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/petcare')}>Pet Care</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/about')}>About</DropdownMenuItem>
                {!user && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/login')}>Login</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/signup')}>Sign Up</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
