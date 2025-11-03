
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import {
  BarChart2,
  Briefcase,
  Calendar,
  CalendarOff,
  DollarSign,
  Folder,
  Home,
  Users,
  Search,
  Bell,
  LogOut,
  User as UserIcon,
  Banknote,
  ImageIcon,
  UploadCloud,
  KeyRound,
} from 'lucide-react';
import Image from 'next/image';
import {
  doc,
  setDoc,
  getDoc,
  DocumentSnapshot,
  Firestore,
} from 'firebase/firestore';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ThemeToggle } from '@/components/theme-toggle';
import { useUser, useFirestore, useAuth, setDocumentNonBlocking } from '@/firebase';
import { useEffect, useState, useMemo, useRef } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { signOut } from 'firebase/auth';
import type { UserProfile } from '@/lib/types';
import { useDoc } from '@/firebase/firestore/use-doc';
import { useMemoFirebase } from '@/firebase/provider';
import { placeholderImages } from '@/lib/placeholder-images';
import { useToast } from '@/hooks/use-toast';
import { ChangePasswordForm } from './components/change-password-form';

type DashboardLayoutProps = {
  children: ReactNode;
};

const allNavItems = [
  { href: '/dashboard', icon: Home, label: 'Dashboard', roles: ['Admin', 'HR', 'Team Leader', 'Employee', 'IT Support'] },
  { href: '/dashboard/employees', icon: Users, label: 'Employees', roles: ['Admin', 'HR', 'Team Leader'] },
  { href: '/dashboard/attendance', icon: Calendar, label: 'Attendance', roles: ['Admin', 'HR', 'Team Leader', 'Employee'] },
  { href: '/dashboard/leaves', icon: CalendarOff, label: 'Leaves', roles: ['Admin', 'HR', 'Team Leader', 'Employee'] },
  { href: '/dashboard/performance', icon: BarChart2, label: 'Performance', roles: ['Admin', 'HR', 'Team Leader'] },
  { href: '/dashboard/salary', icon: DollarSign, label: 'Salary', roles: ['Admin', 'HR'] },
  { href: '/dashboard/finance', icon: Banknote, label: 'Finance', roles: ['Admin', 'HR'] },
  { href: '/dashboard/content', icon: Folder, label: 'Content', roles: ['Admin', 'HR', 'IT Support'] },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);


  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/login');
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user || !firestore || !userProfile) {
      return;
    }
    
    // Admins and HR can change pictures directly.
    if (['Admin', 'HR'].includes(userProfile.role)) {
        toast({
            title: "Uploading...",
            description: "Your new profile picture is being uploaded.",
        });

        // In a real application, you would upload the file to Firebase Storage here.
        // For now, we will just simulate success with a placeholder.
        const randomAvatar = placeholderImages[Math.floor(Math.random() * placeholderImages.length)].imageUrl;
        const profileRef = doc(firestore, 'users', user.uid);
        setDocumentNonBlocking(profileRef, { avatar: randomAvatar }, { merge: true });
        
        toast({
            title: 'Profile Picture Updated',
            description: 'Your new avatar has been set (using a placeholder for now).',
        });
    } else {
        // Employees submit a request.
        toast({
            title: 'Request Submitted',
            description: 'Your new profile picture has been submitted for approval by HR.',
        });
        // In a real app, you'd create a document in a 'changeRequests' collection.
    }
  };

  const navItems = useMemo(() => {
    if (!userProfile) return [];
    
    const roleDashboardHref = `/dashboard/${userProfile.role.toLowerCase().replace(' ', '-')}`;

    return allNavItems.map(item => {
        if (item.label === 'Dashboard') {
            return { ...item, href: roleDashboardHref };
        }
        return item;
    }).filter(item => item.roles.includes(userProfile.role));
  }, [userProfile]);

  if (isUserLoading || isProfileLoading) {
    return (
        <div className="flex h-screen w-full">
            <div className="hidden md:flex md:w-64 md:border-r md:p-4 md:flex-col md:gap-4">
                <div className="flex items-center gap-2">
                    <Briefcase className="w-8 h-8 text-primary" />
                    <h1 className="text-xl font-semibold">Fine Web Dev</h1>
                </div>
                <div className="space-y-2">
                    {[...Array(7)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
            </div>
            <div className="flex-1 p-6">
                <Skeleton className="h-full w-full" />
            </div>
        </div>
    );
  }
  
  if (!user || !userProfile) {
    return null; // or a redirect component
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-2">
              <Briefcase className="w-8 h-8 text-primary" />
              <h1 className="text-xl font-semibold group-data-[collapsible=icon]:hidden">Fine Web Dev</h1>
            </div>
            <SidebarTrigger className="hidden md:flex group-data-[collapsible=icon]:hidden" />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
             {navItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                <Link href={item.href} passHref>
                  <SidebarMenuButton
                    as="a"
                    isActive={pathname === item.href || (pathname.startsWith(item.href) && item.href.split('/').length > 2) }
                    tooltip={item.label}
                  >
                      <item.icon />
                      <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        {userProfile && (
          <SidebarFooter>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-sidebar-accent">
                   <Avatar className="h-10 w-10">
                      <AvatarImage src={userProfile.avatar || undefined} alt="User avatar" data-ai-hint="person face" />
                      <AvatarFallback>
                        <UserIcon />
                      </AvatarFallback>
                    </Avatar>
                  <div className="flex-col overflow-hidden group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold">
                      {userProfile.name || 'User'}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {userProfile.role}
                    </span>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                side="top"
                align="start"
                className="w-[var(--sidebar-width)]"
              >
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleUploadClick}>
                  <UploadCloud className="mr-2 h-4 w-4" />
                  <span>
                    {['Admin', 'HR'].includes(userProfile.role) ? 'Upload Picture' : 'Request Picture Change'}
                  </span>
                </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => setIsPasswordFormOpen(true)}>
                  <KeyRound className="mr-2 h-4 w-4" />
                  <span>Change Password</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarFooter>
        )}
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6">
          <SidebarTrigger className="md:hidden" />
          <div className="w-full flex-1">
            <form>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search..."
                  className="w-full appearance-none bg-background pl-8 shadow-none md:w-2/3 lg:w-1/3"
                />
              </div>
            </form>
          </div>
          <ThemeToggle />
          <Button variant="outline" size="icon" className="h-8 w-8">
            <Bell className="h-4 w-4" />
            <span className="sr-only">Toggle notifications</span>
          </Button>
        </header>
        <main className="flex-1 overflow-auto p-4 sm:p-6 bg-muted/40">{children}</main>
        <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            accept="image/png, image/jpeg, image/gif"
        />
        <ChangePasswordForm 
            isOpen={isPasswordFormOpen}
            onOpenChange={setIsPasswordFormOpen}
        />
      </SidebarInset>
    </SidebarProvider>
  );
}
