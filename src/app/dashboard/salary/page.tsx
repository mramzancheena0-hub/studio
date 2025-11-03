
'use client';

import * as React from 'react';
import { MoreHorizontal, Loader2 } from "lucide-react"
import {
  collection,
  collectionGroup,
  Firestore,
  writeBatch,
  doc,
  query,
  where,
  getDocs,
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
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import type { Employee, Salary } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { sendEmailAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

const formatCurrency = (amount: number | null | undefined) => {
    if (amount === null || amount === undefined) {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(0);
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
};

function SalaryTable({ firestore }: { firestore: Firestore }) {
  const { toast } = useToast();
  const [isSendingEmails, setIsSendingEmails] = React.useState(false);
  const [isGenerating, setIsGenerating] = React.useState(false);

  const employeesRef = useMemoFirebase(
    () => collection(firestore, 'employees'),
    [firestore]
  );
  
  const salaryRef = useMemoFirebase(
    () => collectionGroup(firestore, 'salarySlips'),
    [firestore]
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
      const activeEmployees = employees.filter(e => e.status === 'Active');
      const batch = writeBatch(firestore);
      const today = new Date();
      const dateStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

      for (const employee of activeEmployees) {
        // This is a simplification. In a real app, you'd have a user mapping.
        // Assuming employee.id is the same as the user.uid for simplicity.
        const userUid = employee.id; 
        const salarySlipRef = doc(collection(firestore, 'users', userUid, 'salarySlips'));
        
        const newSlip: Salary = {
          id: salarySlipRef.id,
          employeeId: employee.id,
          date: today.toISOString(),
          basePay: 5000, // Example default
          bonuses: 0,
          deductions: 0,
        };
        batch.set(salarySlipRef, newSlip);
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
              <li>Base Salary: ${formatCurrency(salary.basePay)}</li>
              <li>Bonuses: ${formatCurrency(salary.bonuses)}</li>
              <li>Deductions: ${formatCurrency(salary.deductions)}</li>
              <li><strong>Net Salary: ${formatCurrency(netSalary)}</strong></li>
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
                        <TableCell colSpan={6}>
                            <Skeleton className="h-8 w-full" />
                        </TableCell>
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
                    <TableCell>{formatCurrency(salary.basePay)}</TableCell>
                    <TableCell>{formatCurrency(salary.bonuses)}</TableCell>
                    <TableCell>{formatCurrency(salary.deductions)}</TableCell>
                    <TableCell className="text-right font-semibold">{formatCurrency(netSalary)}</TableCell>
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
