
'use client';

import Image from 'next/image';
import * as React from 'react';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import {
  collection,
  doc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import type { Employee, UserProfile } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { EmployeeForm } from './components/employee-form';
import { useToast } from '@/hooks/use-toast';
import { useDoc } from '@/firebase/firestore/use-doc';
import { sendPasswordResetAction } from '@/app/actions';

function EmployeeTable({
  employees,
  isLoading,
  onEdit,
  onDelete,
  onResetPassword,
  canManage,
}: {
  employees: Employee[] | null;
  isLoading: boolean;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
  onResetPassword: (employee: Employee) => void;
  canManage: boolean;
}) {
  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2 w-full">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!employees || employees.length === 0) {
    return (
      <div className="pt-6 text-center text-muted-foreground">
        No employees found.
      </div>
    );
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Employee</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="hidden md:table-cell">Department</TableHead>
            <TableHead className="hidden lg:table-cell">Role</TableHead>
            <TableHead className="hidden lg:table-cell">
              Joining Date
            </TableHead>
            {canManage && (
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {employees.map((employee) => (
            <TableRow key={employee.id}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Image
                    src={employee.avatar}
                    alt={employee.name}
                    width={40}
                    height={40}
                    className="rounded-full object-cover"
                    data-ai-hint="person face"
                  />
                  <div>
                    <div className="font-medium">{employee.name}</div>
                    <div className="text-sm text-muted-foreground truncate max-w-[150px] sm:max-w-none">
                      {employee.email}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant={
                    employee.status === 'Active' ? 'default' : 'destructive'
                  }
                  className={
                    employee.status === 'Active'
                      ? `bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300`
                      : `bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300`
                  }
                >
                  {employee.status}
                </Badge>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {employee.department}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                {employee.role}
              </TableCell>
              <TableCell className="hidden lg:table-cell">
                {new Date(employee.joiningDate).toLocaleDateString()}
              </TableCell>
              {canManage && (
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        aria-haspopup="true"
                        size="icon"
                        variant="ghost"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                        <span className="sr-only">Toggle menu</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => onEdit(employee)}>
                        Edit
                      </DropdownMenuItem>
                       <DropdownMenuItem onClick={() => onResetPassword(employee)}>
                        Reset Password
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive"
                        onClick={() => onDelete(employee)}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <CardFooter className="pt-6">
        <div className="text-xs text-muted-foreground">
          Showing <strong>1-{employees.length}</strong> of{' '}
          <strong>{employees.length}</strong> employees
        </div>
      </CardFooter>
    </>
  );
}

export default function EmployeesPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = React.useState<Employee | null>(null);
  const [employeeToReset, setEmployeeToReset] = React.useState<Employee | null>(null);
  const [activeTab, setActiveTab] = React.useState('all');

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const employeesRef = useMemoFirebase(
    () => (firestore ? collection(firestore, 'employees') : null),
    [firestore]
  );
  
  const activeEmployeesQuery = useMemoFirebase(
    () => (employeesRef && userProfile ? query(employeesRef, where('status', '==', 'Active')) : null),
    [employeesRef, userProfile]
  );

  const inactiveEmployeesQuery = useMemoFirebase(
    () => (employeesRef && userProfile ? query(employeesRef, where('status', '==', 'Inactive')) : null),
    [employeesRef, userProfile]
  );

  const { data: allEmployees, isLoading: isLoadingAll } = useCollection<Employee>(employeesRef);
  const { data: activeEmployees, isLoading: isLoadingActive } = useCollection<Employee>(activeEmployeesQuery);
  const { data: inactiveEmployees, isLoading: isLoadingInactive } = useCollection<Employee>(inactiveEmployeesQuery);

  const canManage = userProfile && ['Admin', 'HR'].includes(userProfile.role);

  const handleAddEmployee = () => {
    setSelectedEmployee(null);
    setIsFormOpen(true);
  };

  const handleEditEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setIsFormOpen(true);
  };
  
  const handleDeleteRequest = (employee: Employee) => {
    setEmployeeToDelete(employee);
  };

  const handleResetRequest = (employee: Employee) => {
    setEmployeeToReset(employee);
  };

  const handleDeleteConfirm = async () => {
    if (employeeToDelete) {
      try {
        const employeeRef = doc(firestore, 'employees', employeeToDelete.id);
        await deleteDoc(employeeRef);
        toast({
          title: 'Employee Deleted',
          description: `${employeeToDelete.name} has been removed from the system.`,
        });
      } catch(error) {
         toast({
          variant: 'destructive',
          title: 'Error Deleting Employee',
          description: `Could not remove ${employeeToDelete.name}. Please try again.`,
        });
        console.error("Error deleting employee:", error)
      } finally {
        setEmployeeToDelete(null);
      }
    }
  };

  const handleResetConfirm = async () => {
    if (!employeeToReset) return;

    const result = await sendPasswordResetAction(employeeToReset.email);

    if (result.success) {
      toast({
        title: 'Password Reset Email Sent',
        description: `An email has been sent to ${employeeToReset.name} with instructions to reset their password.`,
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Failed to Send Email',
        description: result.error || 'An unexpected error occurred.',
      });
    }
    setEmployeeToReset(null);
  };


  const tableData = {
    all: { employees: allEmployees, isLoading: isLoadingAll },
    active: { employees: activeEmployees, isLoading: isLoadingActive },
    inactive: { employees: inactiveEmployees, isLoading: isLoadingInactive },
  }[activeTab];

  const commonTableProps = {
    onEdit: handleEditEmployee,
    onDelete: handleDeleteRequest,
    onResetPassword: handleResetRequest,
    canManage: canManage ?? false,
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle className="text-2xl">Employees</CardTitle>
              <CardDescription>
                Manage your employees and view their details.
              </CardDescription>
            </div>
            {canManage && (
              <Button size="sm" className="gap-1 w-full sm:w-auto" onClick={handleAddEmployee}>
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Add Employee
                </span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3 sm:w-auto sm:inline-flex">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="active">Active</TabsTrigger>
              <TabsTrigger value="inactive">Inactive</TabsTrigger>
            </TabsList>
            <TabsContent value="all">
              <EmployeeTable employees={allEmployees} isLoading={isLoadingAll} {...commonTableProps} />
            </TabsContent>
            <TabsContent value="active">
              <EmployeeTable employees={activeEmployees} isLoading={isLoadingActive} {...commonTableProps} />
            </TabsContent>
            <TabsContent value="inactive">
              <EmployeeTable employees={inactiveEmployees} isLoading={isLoadingInactive} {...commonTableProps} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {canManage && (
        <EmployeeForm
          isOpen={isFormOpen}
          onOpenChange={setIsFormOpen}
          employee={selectedEmployee}
        />
      )}

      {employeeToDelete && (
         <AlertDialog open={!!employeeToDelete} onOpenChange={(isOpen) => !isOpen && setEmployeeToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the employee profile for{' '}
                <strong>{employeeToDelete.name}</strong>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setEmployeeToDelete(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {employeeToReset && (
         <AlertDialog open={!!employeeToReset} onOpenChange={(isOpen) => !isOpen && setEmployeeToReset(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Password Reset</AlertDialogTitle>
              <AlertDialogDescription>
                This will send a password reset email to <strong>{employeeToReset.name}</strong> at the address <strong>{employeeToReset.email}</strong>. Are you sure you want to proceed?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setEmployeeToReset(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleResetConfirm}>
                Send Email
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
