
'use client';

import * as React from 'react';
import {
  collection,
  doc,
  deleteDoc,
  addDoc,
  setDoc,
  Firestore,
} from 'firebase/firestore';
import { useCollection, useMemoFirebase } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { type Budget, type Employee, type Salary } from '@/lib/types';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
};

const budgetFormSchema = z.object({
  departmentName: z.string().min(1, 'Department is required'),
  allocatedAmount: z.coerce.number().min(1, 'Allocated amount is required'),
  year: z.coerce.number().min(2020).max(2050),
  month: z.coerce.number().min(1).max(12),
});

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

interface BudgetFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  departments: string[];
  budget?: Budget | null;
  firestore: Firestore;
}

function BudgetForm({
  isOpen,
  onOpenChange,
  departments,
  budget,
  firestore,
}: BudgetFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      departmentName: '',
      allocatedAmount: 0,
      year: new Date().getFullYear(),
      month: new Date().getMonth() + 1,
    },
  });

  React.useEffect(() => {
    if (budget) {
      form.reset(budget);
    } else {
      form.reset({
        departmentName: '',
        allocatedAmount: 0,
        year: new Date().getFullYear(),
        month: new Date().getMonth() + 1,
      });
    }
  }, [budget, form]);

  const onSubmit = async (values: BudgetFormValues) => {
    setIsSubmitting(true);
    try {
      if (budget) {
        const budgetRef = doc(firestore, 'budgets', budget.id);
        await setDoc(budgetRef, values, { merge: true });
        toast({ title: 'Budget Updated' });
      } else {
        const budgetRef = collection(firestore, 'budgets');
        await addDoc(budgetRef, values);
        toast({ title: 'Budget Added' });
      }
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving budget', error);
      toast({ variant: 'destructive', title: 'Error saving budget' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{budget ? 'Edit Budget' : 'Add Budget'}</DialogTitle>
          <DialogDescription>
            Define a new budget for a department for a specific month and year.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="departmentName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a department" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="allocatedAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Allocated Amount ($)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="50000" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="month"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Month</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      defaultValue={String(field.value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.from({ length: 12 }, (_, i) => (
                          <SelectItem key={i} value={String(i + 1)}>
                            {new Date(0, i).toLocaleString('default', {
                              month: 'long',
                            })}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

interface BudgetPlannerProps {
  firestore: Firestore;
  employees: Employee[] | null;
  salaries: Salary[] | null;
}

export default function BudgetPlanner({
  firestore,
  employees,
  salaries,
}: BudgetPlannerProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedBudget, setSelectedBudget] = React.useState<Budget | null>(null);

  const { toast } = useToast();

  const budgetsRef = useMemoFirebase(
    () => collection(firestore, 'budgets'),
    [firestore]
  );
  const { data: budgets, isLoading: isLoadingBudgets } =
    useCollection<Budget>(budgetsRef);

  const departments = React.useMemo(() => {
    if (!employees) return [];
    return [...new Set(employees.map((e) => e.department))];
  }, [employees]);

  const budgetUsage = React.useMemo(() => {
    if (!budgets || !employees || !salaries) return new Map();

    const usageMap = new Map<
      string,
      { used: number; allocated: number }
    >();
    budgets.forEach((budget) => {
      const key = `${budget.departmentName}-${budget.year}-${budget.month}`;
      usageMap.set(key, { used: 0, allocated: budget.allocatedAmount });
    });

    salaries.forEach((salary) => {
      const employee = employees.find((e) => e.id === salary.employeeId);
      if (!employee) return;

      const salaryDate = new Date(salary.date);
      const year = salaryDate.getFullYear();
      const month = salaryDate.getMonth() + 1;
      const key = `${employee.department}-${year}-${month}`;

      if (usageMap.has(key)) {
        const current = usageMap.get(key)!;
        const netSalary = (salary.basePay || 0) + (salary.bonuses || 0) - (salary.deductions || 0);
        usageMap.set(key, { ...current, used: current.used + netSalary });
      }
    });

    return usageMap;
  }, [budgets, employees, salaries]);
  
  const handleAddBudget = () => {
    setSelectedBudget(null);
    setIsFormOpen(true);
  };

  const handleEditBudget = (budget: Budget) => {
    setSelectedBudget(budget);
    setIsFormOpen(true);
  };

  const handleDeleteBudget = async (budgetId: string) => {
    if (window.confirm('Are you sure you want to delete this budget?')) {
        try {
            await deleteDoc(doc(firestore, 'budgets', budgetId));
            toast({ title: 'Budget Deleted' });
        } catch (error) {
            console.error('Error deleting budget', error);
            toast({ variant: 'destructive', title: 'Error deleting budget' });
        }
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Budget Planner</CardTitle>
            <CardDescription>
              Define and monitor monthly departmental budgets.
            </CardDescription>
          </div>
          <Button size="sm" onClick={handleAddBudget}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Budget
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Department</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Allocated</TableHead>
              <TableHead>Used</TableHead>
              <TableHead>Remaining</TableHead>
              <TableHead className="w-[200px]">Utilization</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingBudgets ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : budgets && budgets.length > 0 ? (
              budgets.map((budget) => {
                 const key = `${budget.departmentName}-${budget.year}-${budget.month}`;
                 const usage = budgetUsage.get(key) || { used: 0, allocated: budget.allocatedAmount };
                 const remaining = usage.allocated - usage.used;
                 const utilization = (usage.used / usage.allocated) * 100;

                return (
                  <TableRow key={budget.id} onClick={() => handleEditBudget(budget)} className="cursor-pointer">
                    <TableCell className="font-medium">{budget.departmentName}</TableCell>
                    <TableCell>{new Date(budget.year, budget.month - 1).toLocaleString('default', { month: 'long' })}, {budget.year}</TableCell>
                    <TableCell>{formatCurrency(usage.allocated)}</TableCell>
                    <TableCell>{formatCurrency(usage.used)}</TableCell>
                    <TableCell className={remaining < 0 ? 'text-destructive' : ''}>{formatCurrency(remaining)}</TableCell>
                    <TableCell><Progress value={utilization} className="h-2" /></TableCell>
                    <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDeleteBudget(budget.id)}}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  No budgets defined.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
       <BudgetForm 
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        departments={departments}
        budget={selectedBudget}
        firestore={firestore}
       />
    </Card>
  );
}
