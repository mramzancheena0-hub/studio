
'use client';

import * as React from 'react';
import { MoreHorizontal } from "lucide-react"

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
import { collection, collectionGroup, Firestore } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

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

  return (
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
  );
}

export default function SalaryPage() {
  const firestore = useFirestore();
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
            <div>
                <CardTitle>Salary Management</CardTitle>
                <CardDescription>
                Calculate salaries, generate, and distribute payslips.
                </CardDescription>
            </div>
            <div className="flex gap-2">
                <Button variant="outline">Email Slips</Button>
                <Button>Generate Payslips</Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        {firestore ? <SalaryTable firestore={firestore} /> : (
            <div className="space-y-2">
                 {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                ))}
            </div>
        )}
      </CardContent>
    </Card>
  )
}
