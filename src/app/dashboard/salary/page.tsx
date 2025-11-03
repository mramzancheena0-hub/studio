
'use client';

import * as React from 'react';
import { MoreHorizontal, Loader2 } from "lucide-react"
import {
  collection,
  collectionGroup,
  Firestore,
  writeBatch,
  doc,
} from 'firebase/firestore';

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { Employee, Salary, UserProfile } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { sendEmailAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/utils';
import { useDoc } from '@/firebase/firestore/use-doc';

function SalaryTable({ firestore }: { firestore: Firestore }) {
  const { toast } = useToast();
  const [isSendingEmails, setIsSendingEmails] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const { user } = useUser();

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const employeesRef = useMemoFirebase(
    () => collection(firestore, 'employees'),
    [firestore]
  );
  
  const salaryRef = useMemoFirebase(
    () => (firestore && userProfile && ['Admin', 'HR'].includes(userProfile.role)) ? collectionGroup(firestore, 'salarySlips') : null,
    [firestore, userProfile]
  );

  const { data: employees, isLoading: isLoadingEmployees } = useCollection<Employee>(employeesRef);
  const { data: salaryData, isLoading: isLoadingSalaries } = useCollection<Salary>(salaryRef);

  const isLoading = isLoadingEmployees || isLoadingSalaries;

  const handleGeneratePayslips = async () => {
    if (!employees) {
      toast({ variant: 'destructive', title: 'Error', description: 'Employee data not loaded yet.' });
      return;
    }
    setIsGenerating(true);
    toast({ title: 'Generating Payslips', description: 'Please wait...' });

    try {
      const activeEmployees = employees.filter(e => e.status === 'Active' && e.hourlyRate && e.hourlyRate > 0);
      const batch = writeBatch(firestore);
      const today = new Date();
      
      for (const employee of activeEmployees) {
        // This is a simplification. In a real app, you'd have a user mapping.
        // We need a robust way to map employee records to auth user UIDs.
        // For this demo, we'll assume we can find a user with a matching email.
        // A more robust system would store the auth UID on the employee document.
        const userUid = employee.id; 
        
        if (userUid) {
            const salarySlipRef = doc(collection(firestore, 'users', userUid, 'salarySlips'));
            
            const newSlip: Omit<Salary, 'id'> = {
              employeeId: employee.id,
              date: today.toISOString(),
              basePay: employee.hourlyRate ? employee.hourlyRate * 160 : 5000, // Example default
              bonuses: 0,
              deductions: 0,
            };
            batch.set(salarySlipRef, {...newSlip, id: salarySlipRef.id});
        }
      }

      await batch.commit();

      toast({
        title: 'Payslips Generated',
        description: `Successfully generated payslips for ${activeEmployees.length} active employees.`,
      });

    } catch (error) {
      console.error('Error generating payslips:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Could not generate payslips. See console for details.',
      });
    } finally {
      setIsGenerating(false);
    }
  };


  const handleEmailSlips = async () => {
    if (!salaryData || !employees) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Salary data or employee data is not available to send slips.',
      });
      return;
    }
    setIsSendingEmails(true);
    toast({
      title: 'Sending Emails',
      description: `Preparing to send ${salaryData.length} salary slips...`,
    });

    let emailsSent = 0;
    for (const salary of salaryData) {
      const employee = employees.find(e => e.id === salary.employeeId);
      if (employee && employee.email) {
        const netSalary = (salary.basePay || 0) + (salary.bonuses || 0) - (salary.deductions || 0);
        const result = await sendEmailAction({
          to: employee.email,
          subject: `Your Salary Slip for ${new Date(salary.date).toLocaleString('default', { month: 'long', year: 'numeric' })}`,
          body: `
            <h1>Salary Slip</h1>
            <p>Hi ${employee.name},</p>
            <p>Here is your salary slip for ${new Date(salary.date).toLocaleString('default', { month: 'long', year: 'numeric' })}.</p>
            <ul>
              <li>Base Salary: ${formatCurrency(salary.basePay, 'PKR')}</li>
              <li>Bonuses: ${formatCurrency(salary.bonuses, 'PKR')}</li>
              <li>Deductions: ${formatCurrency(salary.deductions, 'PKR')}</li>
              <li><strong>Net Salary: ${formatCurrency(netSalary, 'PKR')}</strong></li>
            </ul>
            <p>Thanks,<br/>The HR Team</p>
          `
        });
        if (result.success) {
          emailsSent++;
        }
      }
    }

    setIsSendingEmails(false);
    toast({
      title: 'Process Complete',
      description: `${emailsSent} of ${salaryData.length} salary slips have been sent.`,
    });
  };

  return (
    <>
      <div className="flex items-center justify-between mb-4 px-6 pt-6">
        <div>
          <CardTitle>Salary Management</CardTitle>
          <CardDescription>
          Calculate salaries, generate, and distribute payslips.
          </CardDescription>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleEmailSlips} disabled={isSendingEmails || isLoading || isGenerating}>
              {isSendingEmails && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Email Slips
            </Button>
            <Button onClick={handleGeneratePayslips} disabled={isGenerating || isLoading || isSendingEmails}>
              {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Generate Payslips
            </Button>
        </div>
      </div>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Base Salary</TableHead>
              <TableHead>Bonus</TableHead>
              <TableHead>Deductions</TableHead>
              <TableHead className="text-right">Net Salary</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
                [...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                        <TableCell className="font-medium"><Skeleton className="h-5 w-32" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-5 w-28 ml-auto" /></TableCell>
                        <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                ))
            ) : salaryData && employees && salaryData.length > 0 ? (
                salaryData.map((salary) => {
                const employee = employees.find(e => e.id === salary.employeeId);
                if (!employee) return null;

                const netSalary = (salary.basePay || 0) + (salary.bonuses || 0) - (salary.deductions || 0);

                return (
                    <TableRow key={salary.id}>
                    <TableCell className="font-medium">{employee.name}</TableCell>
                    <TableCell>{formatCurrency(salary.basePay, 'PKR')}</TableCell>
                    <TableCell>{formatCurrency(salary.bonuses, 'PKR')}</TableCell>
                    <TableCell>{formatCurrency(salary.deductions, 'PKR')}</TableCell>
                    <TableCell className="text-right font-semibold">{formatCurrency(netSalary, 'PKR')}</TableCell>
                    <TableCell className="text-right">
                        <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem>View Payslip</DropdownMenuItem>
                            <DropdownMenuItem>Export as PDF</DropdownMenuItem>
                        </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                    </TableRow>
                )
                })
            ) : (
                <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No salary data found.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </>
  );
}

export default function SalaryPage() {
  const firestore = useFirestore();
  
  return (
    <Card>
        {firestore ? <SalaryTable firestore={firestore} /> : (
            <div className="space-y-4 p-6">
                <div className="flex items-center justify-between">
                    <div className="space-y-2">
                        <Skeleton className="h-6 w-48" />
                        <Skeleton className="h-4 w-72" />
                    </div>
                    <div className="flex gap-2">
                        <Skeleton className="h-10 w-28" />
                        <Skeleton className="h-10 w-36" />
                    </div>
                </div>
                 {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                ))}
            </div>
        )}
    </Card>
  )
}
