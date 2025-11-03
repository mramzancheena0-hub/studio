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
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { useToast } from '@/hooks/use-toast';
import { type Income, type UserProfile } from '@/lib/types';
import { CalendarIcon, Loader2, MoreHorizontal, PlusCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format } from 'date-fns';
import { cn, formatCurrency } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';


const incomeFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  amount: z.coerce.number().min(0.01, 'Amount must be greater than 0'),
  currency: z.enum(['USD', 'PKR']),
  category: z.enum(["Project", "Sales", "Services", "Other"]),
  date: z.date({ required_error: 'Income date is required.' }),
});

type IncomeFormValues = z.infer<typeof incomeFormSchema>;

interface IncomeFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  income?: Income | null;
  firestore: Firestore;
  user: UserProfile;
}

function IncomeForm({
  isOpen,
  onOpenChange,
  income,
  firestore,
  user
}: IncomeFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<IncomeFormValues>({
    resolver: zodResolver(incomeFormSchema),
    defaultValues: {
      title: '',
      amount: 0,
      currency: 'PKR',
      category: 'Other',
      date: new Date(),
    },
  });

  React.useEffect(() => {
    if (income) {
      form.reset({
        ...income,
        date: new Date(income.date),
      });
    } else {
      form.reset({
        title: '',
        amount: 0,
        currency: 'PKR',
        category: 'Other',
        date: new Date(),
      });
    }
  }, [income, form]);

  const onSubmit = async (values: IncomeFormValues) => {
    setIsSubmitting(true);

    const incomeData = {
        ...values,
        date: values.date.toISOString(),
    }

    try {
      if (income) {
        const incomeRef = doc(firestore, 'incomes', income.id);
        await setDoc(incomeRef, incomeData, { merge: true });
        toast({ title: 'Income Updated' });
      } else {
        const incomeRef = collection(firestore, 'incomes');
        const newDoc = await addDoc(incomeRef, {
            ...incomeData,
            addedBy: user.id,
            addedByName: user.name,
        });
        await setDoc(newDoc, { id: newDoc.id }, { merge: true });
        toast({ title: 'Income Added' });
      }
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving income', error);
      toast({ variant: 'destructive', title: 'Error saving income' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{income ? 'Edit Income' : 'Add Income'}</DialogTitle>
          <DialogDescription>
            Record a new source of company income.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Project Phoenix final payment" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
                 <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="Project">Project</SelectItem>
                                    <SelectItem value="Sales">Sales</SelectItem>
                                    <SelectItem value="Services">Services</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="currency"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Currency</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select currency" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    <SelectItem value="PKR">PKR</SelectItem>
                                    <SelectItem value="USD">USD</SelectItem>
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
             <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="25000.00" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
            />
             <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Income Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={'outline'}
                          className={cn(
                            'w-full pl-3 text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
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


export default function IncomeManager({ firestore, user }: { firestore: Firestore, user: UserProfile }) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedIncome, setSelectedIncome] = React.useState<Income | null>(null);
  const { toast } = useToast();

  const incomesRef = useMemoFirebase(
    () => collection(firestore, 'incomes'),
    [firestore]
  );
  const { data: incomes, isLoading: isLoadingIncomes } =
    useCollection<Income>(incomesRef);

  const handleAddIncome = () => {
    setSelectedIncome(null);
    setIsFormOpen(true);
  };

  const handleEditIncome = (income: Income) => {
    setSelectedIncome(income);
    setIsFormOpen(true);
  };
  
  const handleDeleteIncome = async (incomeId: string) => {
      if(window.confirm('Are you sure you want to delete this income record?')) {
          try {
              await deleteDoc(doc(firestore, 'incomes', incomeId));
              toast({ title: "Income Deleted" });
          } catch (error) {
              console.error("Error deleting income:", error);
              toast({ variant: "destructive", title: "Error deleting income" });
          }
      }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Income Manager</CardTitle>
            <CardDescription>
              Record and track all company revenue.
            </CardDescription>
          </div>
          <Button size="sm" onClick={handleAddIncome}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Income
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Added By</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoadingIncomes ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : incomes && incomes.length > 0 ? (
              incomes.map((income) => (
                <TableRow key={income.id}>
                  <TableCell className="font-medium">{income.title}</TableCell>
                  <TableCell>{income.category}</TableCell>
                  <TableCell>{format(new Date(income.date), 'PPP')}</TableCell>
                  <TableCell>{income.addedByName}</TableCell>
                  <TableCell className="text-right font-medium">{formatCurrency(income.amount, income.currency)}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleEditIncome(income)}>Edit</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteIncome(income.id)}>Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center">
                  No income recorded.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
      {isFormOpen && (
        <IncomeForm
            isOpen={isFormOpen}
            onOpenChange={setIsFormOpen}
            income={selectedIncome}
            firestore={firestore}
            user={user}
        />
      )}
    </Card>
  );
}
