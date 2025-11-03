'use client';

import * as React from 'react';
import {
  collection,
  doc,
  Firestore,
  query,
  where,
  getDocs,
} from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { type Employee, type Salary } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save } from 'lucide-react';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { addDoc } from 'firebase/firestore';

interface FinanceCalculatorProps {
  firestore: Firestore;
  employees: Employee[] | null;
  salaries: Salary[] | null;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

export default function FinanceCalculator({
  firestore,
  employees,
  salaries,
}: FinanceCalculatorProps) {
  const { toast } = useToast();
  const [selectedEmployeeId, setSelectedEmployeeId] = React.useState<
    string | null
  >(null);
  const [baseSalary, setBaseSalary] = React.useState(0);
  const [bonusPercent, setBonusPercent] = React.useState(0);
  const [taxPercent, setTaxPercent] = React.useState(0);
  const [otherDeductions, setOtherDeductions] = React.useState(0);
  const [isSaving, setIsSaving] = React.useState(false);

  const { bonusAmount, taxAmount, netSalary } = React.useMemo(() => {
    const bonus = baseSalary * (bonusPercent / 100);
    const tax = baseSalary * (taxPercent / 100);
    const net = baseSalary + bonus - tax - otherDeductions;
    return { bonusAmount: bonus, taxAmount: tax, netSalary: net };
  }, [baseSalary, bonusPercent, taxPercent, otherDeductions]);

  const handleSaveToRecord = async () => {
    if (!selectedEmployeeId) {
      toast({
        variant: 'destructive',
        title: 'No employee selected',
        description: 'Please select an employee to save the salary record.',
      });
      return;
    }
    setIsSaving(true);
    
    try {
        const today = new Date();
        const year = today.getFullYear();
        const month = today.getMonth();
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0);

        const salarySlipsRef = collection(firestore, 'users', selectedEmployeeId, 'salarySlips');
        
        // This is a simplification. In a real-world high-traffic app, this read-then-write
        // could lead to a race condition. For this context, it's acceptable.
        const q = query(salarySlipsRef, where('date', '>=', startDate.toISOString()), where('date', '<=', endDate.toISOString()));
        const existingSlips = await getDocs(q);

        const salaryData: Omit<Salary, 'id'> = {
            employeeId: selectedEmployeeId,
            date: today.toISOString(),
            basePay: baseSalary,
            bonuses: bonusAmount,
            deductions: taxAmount + otherDeductions,
        };
        
        if (!existingSlips.empty) {
            // Update the first existing slip for the month
            const slipToUpdate = existingSlips.docs[0];
            const docRef = doc(firestore, 'users', selectedEmployeeId, 'salarySlips', slipToUpdate.id);
            setDocumentNonBlocking(docRef, salaryData, { merge: true });
            toast({
                title: 'Salary Record Updated',
                description: `Updated salary for the current month.`,
            });
        } else {
            // Create a new slip
            const newDocRef = doc(salarySlipsRef);
            setDocumentNonBlocking(newDocRef, { ...salaryData, id: newDocRef.id }, { merge: true });
            toast({
                title: 'Salary Record Saved',
                description: `New salary record created for the current month.`,
            });
        }

    } catch (error) {
        console.error("Error saving salary record:", error);
        toast({
            variant: 'destructive',
            title: 'Error Saving Record',
            description: 'Could not save the salary record. Please check console for details.',
        });
    } finally {
        setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Finance Calculator</CardTitle>
        <CardDescription>
          Quickly calculate and save payroll details.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="employee-select">Employee</Label>
          <Select onValueChange={setSelectedEmployeeId}>
            <SelectTrigger id="employee-select">
              <SelectValue placeholder="Select an employee" />
            </SelectTrigger>
            <SelectContent>
              {employees?.map((emp) => (
                <SelectItem key={emp.id} value={emp.id}>
                  {emp.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="base-salary">Base Salary ($)</Label>
            <Input
              id="base-salary"
              type="number"
              value={baseSalary}
              onChange={(e) => setBaseSalary(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bonus-percent">Bonus (%)</Label>
            <Input
              id="bonus-percent"
              type="number"
              value={bonusPercent}
              onChange={(e) => setBonusPercent(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="tax-percent">Tax (%)</Label>
            <Input
              id="tax-percent"
              type="number"
              value={taxPercent}
              onChange={(e) => setTaxPercent(parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="other-deductions">Deductions ($)</Label>
            <Input
              id="other-deductions"
              type="number"
              value={otherDeductions}
              onChange={(e) =>
                setOtherDeductions(parseFloat(e.target.value) || 0)
              }
            />
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-dashed">
            <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Bonus Amount:</span>
                <span className="font-medium">{formatCurrency(bonusAmount)}</span>
            </div>
             <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Tax Deduction:</span>
                <span className="font-medium">{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between items-center text-lg font-semibold">
                <span>Final Net Salary:</span>
                <span>{formatCurrency(netSalary)}</span>
            </div>
        </div>

        <Button onClick={handleSaveToRecord} disabled={!selectedEmployeeId || isSaving} className="w-full">
            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save to Salary Record
        </Button>
      </CardContent>
    </Card>
  );
}
