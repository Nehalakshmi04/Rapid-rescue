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
import Logo from './Logo';

const linkCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-ink text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
  }`;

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
    <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <Logo />

          {/* Navigation */}
          <nav className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/70 p-1 shadow-soft">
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
                className="relative bg-red-600 hover:bg-red-700 text-white font-bold px-3 sm:px-5 rounded-full shadow-glow"
              >
                <span className="absolute inset-1 rounded-full bg-red-400/50 animate-ping-slow" aria-hidden="true" />
                <Siren className="relative h-4 w-4" />
                <span className="relative hidden sm:inline">SOS</span>
              </Button>
            )}
            <Button
              onClick={() => window.open('tel:112', '_self')}
              variant="outline"
              className="hidden sm:inline-flex border-slate-200 text-ink hover:bg-slate-50 rounded-full font-semibold"
            >
              <Phone className="h-4 w-4 text-red-600" />
              112
            </Button>

            {user && <NotificationBell />}

            {!user ? (
              <div className="hidden md:flex space-x-2">
                <Button onClick={() => navigate('/login')} variant="ghost" className="rounded-full text-ink">
                  Log in
                </Button>
                <Button onClick={() => navigate('/signup')} className="rounded-full bg-ink hover:bg-ink-soft text-white px-5">
                  Sign up
                </Button>
              </div>
            ) : (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="rounded-full pl-1 pr-3 border-slate-200 hover:bg-slate-50 gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">
                      {user.userType === 'admin' ? <ShieldCheck className="h-3.5 w-3.5" /> : user.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-[8rem] truncate">{user.name.split(' ')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60 rounded-2xl border-slate-200 bg-white p-1.5 shadow-lift">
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
                <Button variant="outline" size="icon" aria-label="Menu" className="rounded-full border-slate-200">
                  <Menu className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-2xl border-slate-200 bg-white p-1.5 shadow-lift">
                <DropdownMenuItem onClick={() => navigate('/services')}>Services</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/professional-help')}>Professional Help</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/petcare')}>Pet Care</DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/about')}>About</DropdownMenuItem>
                {user && <DropdownMenuItem onClick={() => navigate(homeFor(user))}>{dashboardLabel}</DropdownMenuItem>}
                <DropdownMenuItem onClick={() => window.open('tel:112', '_self')} className="sm:hidden text-red-600">Call 112</DropdownMenuItem>
                {!user && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate('/login')}>Log in</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/signup')}>Sign up</DropdownMenuItem>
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
