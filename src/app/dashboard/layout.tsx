
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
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
  Bell
} from "lucide-react";
import Image from "next/image";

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
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { employees } from "@/lib/data";

type DashboardLayoutProps = {
  children: ReactNode;
};

const navItems = [
  { href: "/dashboard", icon: Home, label: "Dashboard" },
  { href: "/dashboard/employees", icon: Users, label: "Employees" },
  { href: "/dashboard/attendance", icon: Calendar, label: "Attendance" },
  { href: "/dashboard/leaves", icon: CalendarOff, label: "Leaves" },
  { href: "/dashboard/performance", icon: BarChart2, label: "Performance" },
  { href: "/dashboard/salary", icon: DollarSign, label: "Salary" },
  { href: "/dashboard/content", icon: Folder, label: "Content" },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const currentUser = employees.find(e => e.role === "Admin");

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <Briefcase className="w-8 h-8 text-primary" />
            <h1 className="text-xl font-semibold">Fine Web Dev</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {navItems.map((item) => (
              <SidebarMenuItem key={item.label}>
                <Link href={item.href} legacyBehavior passHref>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname.startsWith(item.href) && (item.href !== '/dashboard' || pathname === '/dashboard')}
                    tooltip={item.label}
                  >
                    <a>
                      <item.icon />
                      <span>{item.label}</span>
                    </a>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        {currentUser && (
            <SidebarFooter>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                         <button className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-sidebar-accent">
                            <Image
                                src={currentUser.avatar}
                                alt="User avatar"
                                width={40}
                                height={40}
                                className="rounded-full"
                                data-ai-hint="person face"
                            />
                            <div className="flex flex-col overflow-hidden">
                                <span className="truncate font-semibold">{currentUser.name}</span>
                                <span className="truncate text-xs text-muted-foreground">{currentUser.role}</span>
                            </div>
                        </button>
                    </DropdownMenuTrigger>
                     <DropdownMenuContent side="top" align="start" className="w-[var(--sidebar-width)]">
                        <DropdownMenuLabel>My Account</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>Settings</DropdownMenuItem>
                        <DropdownMenuItem>Support</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>Logout</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarFooter>
        )}
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6">
          <SidebarTrigger className="md:hidden"/>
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
        <main className="flex-1 p-4 sm:p-6 bg-muted/40">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}
