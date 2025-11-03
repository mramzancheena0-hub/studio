
'use client';

import * as React from 'react';
import { collection, collectionGroup, Firestore, query } from 'firebase/firestore';
import { Banknote, FileDigit, Landmark, Users, DollarSign, TrendingUp, Settings, Mail, FileText } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { Employee, Salary, UserProfile, Expense, Income } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import DepartmentPieChart from './components/department-pie-chart';
import SalaryLineChart from './components/salary-line-chart';
import BudgetPlanner from './components/budget-planner';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import FinanceCalculator from './components/finance-calculator';
import ExpenseManager from './components/expense-manager';
import IncomeManager from './components/income-manager';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { sendEmailAction } from '@/app/actions';
import { Loader2 } from 'lucide-react';

const ReportCard = ({ userProfile, currency, ...data }: { userProfile: UserProfile, currency: 'USD' | 'PKR', totalIncome: number, totalExpenses: number, netProfit: number, totalSalary: number, totalBonuses: number, totalDeductions: number }) => {
    const { toast } = useToast();
    const [isSending, setIsSending] = React.useState(false);
    const [reportHtml, setReportHtml] = React.useState<string | null>(null);

    const generateReportHtml = () => {
        const report = `
            <h2>Monthly Finance Report</h2>
            <p>Here is the financial summary for the latest period.</p>
            <table style="width: 100%; border-collapse: collapse;">
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Total Income:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.totalIncome, currency)}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Total Expenses:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.totalExpenses, currency)}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Net Profit:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.netProfit, currency)}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Salary:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalSalary, currency)}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Bonuses:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalBonuses, currency)}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Deductions:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalDeductions, currency)}</td></tr>
            </table>
            <p style="margin-top: 16px; font-size: 12px; color: #888;">This report was generated on ${new Date().toLocaleDateString()}.</p>
        `;
        setReportHtml(report);
        return report;
    };

    const handleEmailReport = async () => {
        setIsSending(true);
        const htmlContent = reportHtml || generateReportHtml();
        
        const result = await sendEmailAction({
            to: userProfile.email,
            subject: 'Your Monthly Finance Report',
            body: htmlContent
        });

        if (result.success) {
            toast({
                title: 'Report Sent',
                description: `The financial summary has been sent to ${userProfile.email}.`
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Error Sending Report',
                description: 'Could not send the email. Please try again.'
            });
        }
        setIsSending(false);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Reports & Exports
                </CardTitle>
                <CardDescription>Generate and distribute financial summaries.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Button onClick={handleEmailReport} disabled={isSending} className="w-full">
                    {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                    Email Report to Admin
                </Button>
                {reportHtml && (
                    <div className="mt-4 rounded-lg border bg-muted p-4">
                        <h4 className="font-semibold mb-2">Report Preview:</h4>
                        <div className="text-sm" dangerouslySetInnerHTML={{ __html: reportHtml }} />
                    </div>
                )}
            </CardContent>
        </Card>
    );
};


const FinanceDashboardContent = ({ 
    firestore, 
    employees, 
    salaries, 
    expenses, 
    incomes, 
    isLoading, 
    userProfile,
    currency
}: { 
    firestore: Firestore, 
    employees: Employee[] | null, 
    salaries: Salary[] | null, 
    expenses: Expense[] | null, 
    incomes: Income[] | null, 
    isLoading: boolean, 
    userProfile: UserProfile,
    currency: 'USD' | 'PKR'
}) => {
  
    const {
      totalSalary,
      totalBonuses,
      totalDeductions,
      departmentExpenses,
      salaryVsBonusData,
      budgetUtilization,
      totalExpenses,
      totalIncome,
      netProfit,
    } = React.useMemo(() => {
        if (!salaries || !employees || !expenses || !incomes) {
            return {
              totalSalary: 0,
              totalBonuses: 0,
              totalDeductions: 0,
              departmentExpenses: [],
              salaryVsBonusData: [],
              budgetUtilization: 0,
              totalExpenses: 0,
              totalIncome: 0,
              netProfit: 0,
            };
        }

        const monthlyData: { [key: string]: { salary: number, bonus: number }} = {};

        let totalSalary = 0;
        let totalBonuses = 0;
        let totalDeductions = 0;

        const departmentExpensesMap = new Map<string, number>();

        salaries.forEach(salary => {
            const employee = employees.find(e => e.id === salary.employeeId);
            const netSalary = (salary.basePay || 0) + (salary.bonuses || 0) - (salary.deductions || 0);

            totalSalary += (salary.basePay || 0);
            totalBonuses += (salary.bonuses || 0);
            totalDeductions += (salary.deductions || 0);

            if (employee?.department) {
                const currentDeptExpense = departmentExpensesMap.get(employee.department) || 0;
                departmentExpensesMap.set(employee.department, currentDeptExpense + netSalary);
            }
            
            const month = new Date(salary.date).toLocaleString('default', { month: 'short' });
            if (!monthlyData[month]) {
                monthlyData[month] = { salary: 0, bonus: 0 };
            }
            monthlyData[month].salary += salary.basePay || 0;
            monthlyData[month].bonus += salary.bonuses || 0;
        });
        
        const otherExpensesValue = expenses.reduce((acc, expense) => acc + expense.amount, 0);
        const totalIncome = incomes.reduce((acc, income) => acc + income.amount, 0);

        const totalPayroll = totalSalary + totalBonuses;
        const totalExpenses = totalPayroll + otherExpensesValue;
        const netProfit = totalIncome - totalExpenses;

        const departmentExpenses = Array.from(departmentExpensesMap.entries()).map(([name, value]) => ({ name, value }));
        
        const salaryVsBonusData = Object.entries(monthlyData).map(([name, values]) => ({
            name,
            salary: values.salary,
            bonus: values.bonus,
        }));
        
        const totalBudget = 500000;
        const budgetUtilization = totalBudget > 0 ? (totalSalary + totalBonuses) / totalBudget * 100 : 0;
  
        return { totalSalary, totalBonuses, totalDeductions, departmentExpenses, salaryVsBonusData, budgetUtilization, totalExpenses, totalIncome, netProfit };

    }, [salaries, employees, expenses, incomes]);

    if(isLoading){
        return (
            <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <Card key={i}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <Skeleton className="h-5 w-24" />
                                <Skeleton className="h-4 w-4" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-8 w-32" />
                                <Skeleton className="h-4 w-40 mt-1" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <Card className="col-span-4">
                        <CardHeader>
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-4 w-64 mt-1" />
                        </CardHeader>
                        <CardContent className="pl-2">
                            <Skeleton className="h-[350px] w-full" />
                        </CardContent>
                    </Card>
                    <Card className="col-span-4 lg:col-span-3">
                        <CardHeader>
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-4 w-64 mt-1" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-[350px] w-full rounded-full" />
                        </CardContent>
                    </Card>
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Income
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalIncome, currency)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total revenue recorded
                  </p>
                </CardContent>
              </Card>
               <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Expenses
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalExpenses, currency)}</div>
                  <p className="text-xs text-muted-foreground">
                    Includes payroll and other expenses
                  </p>
                </CardContent>
              </Card>
               <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Net Profit
                  </CardTitle>
                  <Landmark className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${netProfit < 0 ? 'text-destructive' : 'text-green-600'}`}>{formatCurrency(netProfit, currency)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total income minus total expenses
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Payroll</CardTitle>
                  <FileDigit className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalSalary + totalBonuses, currency)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total salary, bonuses, and deductions
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Budget Utilization</CardTitle>
                    <CardDescription>
                        {formatCurrency(totalSalary + totalBonuses, currency)} / {formatCurrency(500000, currency)}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     <Progress value={budgetUtilization} className="w-full" />
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2">
                    <CardHeader>
                        <CardTitle>Salary vs Bonus</CardTitle>
                        <CardDescription>Monthly salary and bonus expenses.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <SalaryLineChart data={salaryVsBonusData} />
                    </CardContent>
                </Card>
                <div className="grid grid-cols-1 gap-6">
                  <Card>
                      <CardHeader>
                          <CardTitle>Department-wise Payroll</CardTitle>
                          <CardDescription>Breakdown of payroll by department.</CardDescription>
                      </CardHeader>
                      <CardContent>
                          <DepartmentPieChart data={departmentExpenses} />
                      </CardContent>
                  </Card>
                  <ReportCard userProfile={userProfile} currency={currency} totalIncome={totalIncome} totalExpenses={totalExpenses} netProfit={netProfit} totalSalary={totalSalary} totalBonuses={totalBonuses} totalDeductions={totalDeductions} />
                </div>
            </div>

             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <BudgetPlanner firestore={firestore} employees={employees} salaries={salaries} currency={currency} />
                </div>
                <div>
                    <FinanceCalculator firestore={firestore} employees={employees} salaries={salaries} currency={currency} />
                </div>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-6">
              <IncomeManager firestore={firestore} user={userProfile} currency={currency} />
              <ExpenseManager firestore={firestore} user={userProfile} currency={currency} />
            </div>
        </div>
    )
}


export default function FinancePage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [currency, setCurrency] = React.useState<'USD' | 'PKR'>('USD');
    
    const userProfileRef = useMemoFirebase(
      () => (user ? doc(firestore, 'users', user.uid) : null),
      [firestore, user]
    );
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    const employeesRef = useMemoFirebase(
      () => (firestore ? collection(firestore, 'employees') : null),
      [firestore]
    );
    const salaryRef = useMemoFirebase(
      () => (firestore ? collectionGroup(firestore, 'salarySlips') : null),
      [firestore]
    );
    const expensesRef = useMemoFirebase(
      () => (firestore ? query(collection(firestore, 'expenses')) : null),
      [firestore]
    );
    const incomesRef = useMemoFirebase(
      () => (firestore ? query(collection(firestore, 'incomes')) : null),
      [firestore]
    );
  
    const { data: employees, isLoading: isLoadingEmployees } = useCollection<Employee>(employeesRef);
    const { data: salaries, isLoading: isLoadingSalaries } = useCollection<Salary>(salaryRef);
    const { data: expenses, isLoading: isLoadingExpenses } = useCollection<Expense>(expensesRef);
    const { data: incomes, isLoading: isLoadingIncomes } = useCollection<Income>(incomesRef);

    const isLoading = isProfileLoading || isLoadingEmployees || isLoadingSalaries || isLoadingExpenses || isLoadingIncomes;
    const canView = !isProfileLoading && userProfile && ['Admin', 'HR'].includes(userProfile.role);
    
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
                <Banknote className="h-8 w-8 text-primary" />
                <div>
                    <h1 className="text-2xl font-semibold">Finance Dashboard</h1>
                    <p className="text-muted-foreground">
                        An overview of the company's financial metrics and budget.
                    </p>
                </div>
            </div>
             <div className="flex items-center gap-2">
                <Settings className="h-4 w-4 text-muted-foreground" />
                <Label htmlFor="currency-select" className="text-sm font-medium">Currency</Label>
                <Select value={currency} onValueChange={(value: 'USD' | 'PKR') => setCurrency(value)}>
                    <SelectTrigger id="currency-select" className="w-[100px]">
                        <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="PKR">PKR</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
        
        {isLoading ? (
            <Skeleton className="h-[600px] w-full" />
        ) : canView && firestore && userProfile ? (
          <FinanceDashboardContent 
            firestore={firestore} 
            employees={employees} 
            salaries={salaries} 
            expenses={expenses} 
            incomes={incomes} 
            isLoading={isLoading} 
            userProfile={userProfile}
            currency={currency}
          />
        ) : (
            <Card>
                <CardHeader>
                    <CardTitle>Access Denied</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>You do not have permission to view this page.</p>
                </CardContent>
            </Card>
        )}
      </div>
    );
}
