
'use client';

import * as React from 'react';
import { collection, collectionGroup, Firestore, query } from 'firebase/firestore';
import { Banknote, FileDigit, Landmark, TrendingDown, TrendingUp, Mail, FileText } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { Employee, Salary, UserProfile, Expense, Income } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const ReportCard = ({ userProfile, ...data }: { userProfile: UserProfile, totalIncome: number, totalExpenses: number, netProfit: number, totalSalary: number, totalBonuses: number, totalDeductions: number }) => {
    const { toast } = useToast();
    const [isSending, setIsSending] = React.useState(false);
    const [reportHtml, setReportHtml] = React.useState<string | null>(null);

    const generateReportHtml = () => {
        const report = `
            <h2>Monthly Finance Report</h2>
            <p>Here is the financial summary for the latest period.</p>
            <table style="width: 100%; border-collapse: collapse;">
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Total Income:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.totalIncome, 'PKR')}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Total Expenses:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.totalExpenses, 'PKR')}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">Net Profit:</td><td style="padding: 8px; text-align: right; font-weight: bold;">${formatCurrency(data.netProfit, 'PKR')}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Salary:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalSalary, 'PKR')}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Bonuses:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalBonuses, 'PKR')}</td></tr>
                <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px;">- Total Deductions:</td><td style="padding: 8px; text-align: right;">${formatCurrency(data.totalDeductions, 'PKR')}</td></tr>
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
}: { 
    firestore: Firestore, 
    employees: Employee[] | null, 
    salaries: Salary[] | null, 
    expenses: Expense[] | null, 
    incomes: Income[] | null, 
    isLoading: boolean, 
    userProfile: UserProfile,
}) => {
  
    const {
      totalSalary,
      totalBonuses,
      totalDeductions,
      departmentExpenses,
      salaryVsBonusData,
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
        
        const totalIncomeValue = incomes.reduce((acc, income) => {
            // A simple conversion for demo, assuming USD incomes are at a 280 rate
            if (income.currency === 'USD') {
                return acc + (income.amount * 280);
            }
            return acc + income.amount;
        }, 0);


        const totalPayroll = totalSalary + totalBonuses;
        const totalExpensesValue = totalPayroll + otherExpensesValue;
        const netProfitValue = totalIncomeValue - totalExpensesValue;

        const departmentExpenses = Array.from(departmentExpensesMap.entries()).map(([name, value]) => ({ name, value }));
        
        const salaryVsBonusData = Object.entries(monthlyData).map(([name, values]) => ({
            name,
            salary: values.salary,
            bonus: values.bonus,
        }));
  
        return { totalSalary, totalBonuses, totalDeductions, departmentExpenses, salaryVsBonusData, totalExpenses: totalExpensesValue, totalIncome: totalIncomeValue, netProfit: netProfitValue };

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
                <div className="pt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
                     <Skeleton className="h-[400px] w-full lg:col-span-2" />
                     <Skeleton className="h-[400px] w-full" />
                </div>
            </div>
        )
    }

    return (
        <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="grid w-full grid-cols-1 sm:w-auto sm:grid-cols-3">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="payroll">Payroll Management</TabsTrigger>
                <TabsTrigger value="transactions">Transactions</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                        Total Income
                    </CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalIncome, 'PKR')}</div>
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
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(totalExpenses, 'PKR')}</div>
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
                    <div className={`text-2xl font-bold ${netProfit < 0 ? 'text-destructive' : 'text-green-600'}`}>{formatCurrency(netProfit, 'PKR')}</div>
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
                    <div className="text-2xl font-bold">{formatCurrency(totalSalary + totalBonuses, 'PKR')}</div>
                    <p className="text-xs text-muted-foreground">
                        Total salary, bonuses, and deductions
                    </p>
                    </CardContent>
                </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <Card className="lg:col-span-3 xl:col-span-2">
                        <CardHeader>
                            <CardTitle>Salary vs Bonus</CardTitle>
                            <CardDescription>Monthly salary and bonus expenses.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <SalaryLineChart data={salaryVsBonusData} />
                        </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1 gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Department-wise Payroll</CardTitle>
                            <CardDescription>Breakdown of payroll by department.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <DepartmentPieChart data={departmentExpenses} />
                        </CardContent>
                    </Card>
                    <ReportCard userProfile={userProfile} totalIncome={totalIncome} totalExpenses={totalExpenses} netProfit={netProfit} totalSalary={totalSalary} totalBonuses={totalBonuses} totalDeductions={totalDeductions} />
                    </div>
                </div>
            </TabsContent>
            <TabsContent value="payroll" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-3 xl:col-span-2">
                        <BudgetPlanner firestore={firestore} employees={employees} salaries={salaries} />
                    </div>
                    <div className="lg:col-span-3 xl:col-span-1">
                        <FinanceCalculator firestore={firestore} employees={employees} salaries={salaries} />
                    </div>
                </div>
            </TabsContent>
             <TabsContent value="transactions" className="space-y-6">
                 <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <IncomeManager firestore={firestore} user={userProfile} />
                    <ExpenseManager firestore={firestore} user={userProfile} />
                </div>
             </TabsContent>
        </Tabs>
    )
}


export default function FinancePage() {
    const firestore = useFirestore();
    const { user } = useUser();
    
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
                        An overview of the company's financial metrics and budget (in PKR).
                    </p>
                </div>
            </div>
        </div>
        
        {isLoading && !userProfile ? (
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
                <div className="pt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
                     <Skeleton className="h-[400px] w-full lg:col-span-2" />
                     <Skeleton className="h-[400px] w-full" />
                </div>
            </div>
        ) : canView && firestore && userProfile ? (
          <FinanceDashboardContent 
            firestore={firestore} 
            employees={employees} 
            salaries={salaries} 
            expenses={expenses} 
            incomes={incomes} 
            isLoading={isLoading} 
            userProfile={userProfile}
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
