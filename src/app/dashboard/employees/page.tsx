
'use client';

import Image from 'next/image';
import { MoreHorizontal, PlusCircle } from 'lucide-react';
import {
  collection,
  doc,
  deleteDoc,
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
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { Employee } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import React from 'react';
import { EmployeeForm } from './components/employee-form';
import { useToast } from '@/hooks/use-toast';
import { deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';

function EmployeeTable({
  employees,
  isLoading,
  onEdit,
  onDelete,
  canManage,
}: {
  employees: Employee[] | null;
  isLoading: boolean;
  onEdit: (employee: Employee) => void;
  onDelete: (employee: Employee) => void;
  canManage: boolean;
}) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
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
        </CardContent>
      </Card>
    );
  }

  if (!employees || employees.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center text-muted-foreground">
          No employees found.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="hidden md:table-cell">Department</TableHead>
              <TableHead className="hidden md:table-cell">Role</TableHead>
              <TableHead className="hidden md:table-cell">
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
                      <div className="text-sm text-muted-foreground">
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
                <TableCell className="hidden md:table-cell">
                  {employee.role}
                </TableCell>
                <TableCell className="hidden md:table-cell">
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
      </CardContent>
      <CardFooter>
        <div className="text-xs text-muted-foreground">
          Showing <strong>1-{employees.length}</strong> of{' '}
          <strong>{employees.length}</strong> employees
        </div>
      </CardFooter>
    </Card>
  );
}

export default function EmployeesPage() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedEmployee, setSelectedEmployee] = React.useState<Employee | null>(null);
  const [employeeToDelete, setEmployeeToDelete] = React.useState<Employee | null>(null);

  const employeesRef = useMemoFirebase(
    () => collection(firestore, 'employees'),
    [firestore]
  );
  const { data: employees, isLoading } = useCollection<Employee>(employeesRef);
  
  const { data: userProfile } = useDoc<any>(
    useMemoFirebase(() => {
      const { user } = useUser();
      return user ? doc(firestore, 'users', user.uid) : null;
    }, [firestore, useUser().user?.uid])
  );

  const canManage = userProfile && ['Admin', 'HR'].includes(userProfile.role);

  const activeEmployees =
    employees?.filter((e) => e.status === 'Active') || null;
  const inactiveEmployees =
    employees?.filter((e) => e.status === 'Inactive') || null;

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

  const handleDeleteConfirm = () => {
    if (employeeToDelete) {
      const employeeRef = doc(firestore, 'employees', employeeToDelete.id);
      deleteDocumentNonBlocking(employeeRef);
      toast({
        title: 'Employee Deleted',
        description: `${employeeToDelete.name} has been removed from the system.`,
      });
      setEmployeeToDelete(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Employees</h2>
          <p className="text-muted-foreground">
            Manage your employees and view their details.
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {canManage && (
            <Button size="sm" className="gap-1" onClick={handleAddEmployee}>
              <PlusCircle className="h-3.5 w-3.5" />
              <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                Add Employee
              </span>
            </Button>
          )}
        </div>
      </div>
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="inactive">Inactive</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          <EmployeeTable employees={employees} isLoading={isLoading} onEdit={handleEditEmployee} onDelete={handleDeleteRequest} canManage={canManage ?? false} />
        </TabsContent>
        <TabsContent value="active">
          <EmployeeTable employees={activeEmployees} isLoading={isLoading} onEdit={handleEditEmployee} onDelete={handleDeleteRequest} canManage={canManage ?? false} />
        </TabsContent>
        <TabsContent value="inactive">
          <EmployeeTable employees={inactiveEmployees} isLoading={isLoading} onEdit={handleEditEmployee} onDelete={handleDeleteRequest} canManage={canManage ?? false} />
        </TabsContent>
      </Tabs>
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
    </div>
  );
}

    