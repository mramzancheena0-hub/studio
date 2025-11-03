
'use client';

import * as React from 'react';
import { collection, collectionGroup, Firestore, query } from 'firebase/firestore';
import { Banknote, FileDigit, Landmark, Users, DollarSign } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase, useUser } from '@/firebase';
import type { Employee, Salary, UserProfile, Expense } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import DepartmentPieChart from './components/department-pie-chart';
import SalaryLineChart from './components/salary-line-chart';
import BudgetPlanner from './components/budget-planner';
import { useDoc } from '@/firebase/firestore/use-doc';
import { doc } from 'firebase/firestore';
import FinanceCalculator from './components/finance-calculator';
import ExpenseManager from './components/expense-manager';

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

const FinanceDashboardContent = ({ firestore, employees, salaries, expenses, isLoading, userProfile }: { firestore: Firestore, employees: Employee[] | null, salaries: Salary[] | null, expenses: Expense[] | null, isLoading: boolean, userProfile: UserProfile }) => {
  
    const {
      totalSalary,
      totalBonuses,
      totalDeductions,
      departmentExpenses,
      salaryVsBonusData,
      budgetUtilization,
      totalExpensesData
    } = React.useMemo(() => {
        if (!salaries || !employees) {
            return {
              totalSalary: 0,
              totalBonuses: 0,
              totalDeductions: 0,
              departmentExpenses: [],
              salaryVsBonusData: [],
              budgetUtilization: 0,
              totalExpensesData: []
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
        
        let otherExpenses = 0;
        if(expenses){
            otherExpenses = expenses.reduce((acc, expense) => acc + expense.amount, 0);
        }

        const totalPayroll = totalSalary + totalBonuses;

        const totalExpensesData = [
            { name: "Total Payroll", value: totalPayroll },
            { name: "Other Expenses", value: otherExpenses },
        ];


        const departmentExpenses = Array.from(departmentExpensesMap.entries()).map(([name, value]) => ({ name, value }));
        
        const salaryVsBonusData = Object.entries(monthlyData).map(([name, values]) => ({
            name,
            salary: values.salary,
            bonus: values.bonus,
        }));
        
        const totalBudget = 500000;
        const budgetUtilization = (totalSalary + totalBonuses) / totalBudget * 100;
  
        return { totalSalary, totalBonuses, totalDeductions, departmentExpenses, salaryVsBonusData, budgetUtilization, totalExpensesData };

    }, [salaries, employees, expenses]);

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
                    Total Salary Expense
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalSalary)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total base pay for all employees
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Bonuses</CardTitle>
                  <FileDigit className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalBonuses)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total bonuses paid out
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Deductions</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(totalDeductions)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total deductions from salaries
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Remaining Budget</CardTitle>
                  <Landmark className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatCurrency(500000 - totalSalary - totalBonuses)}</div>
                  <p className="text-xs text-muted-foreground">
                    Remaining budget for the current period
                  </p>
                </CardContent>
              </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Budget Utilization</CardTitle>
                    <CardDescription>
                        {formatCurrency(totalSalary + totalBonuses)} / {formatCurrency(500000)}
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
                  <Card>
                      <CardHeader>
                          <CardTitle>Total Company Expenses</CardTitle>
                          <CardDescription>Payroll vs Other Expenses.</CardDescription>
                      </CardHeader>
                      <CardContent>
                          <DepartmentPieChart data={totalExpensesData} />
                      </CardContent>
                  </Card>
                </div>
            </div>

             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <BudgetPlanner firestore={firestore} employees={employees} salaries={salaries} />
                </div>
                <div>
                    <FinanceCalculator firestore={firestore} employees={employees} salaries={salaries} />
                </div>
            </div>
             <div className="pt-6">
              <ExpenseManager firestore={firestore} user={userProfile} />
            </div>
        </div>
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
  
    const { data: employees, isLoading: isLoadingEmployees } = useCollection<Employee>(employeesRef);
    const { data: salaries, isLoading: isLoadingSalaries } = useCollection<Salary>(salaryRef);
    const { data: expenses, isLoading: isLoadingExpenses } = useCollection<Expense>(expensesRef);

    const isLoading = isProfileLoading || isLoadingEmployees || isLoadingSalaries || isLoadingExpenses;
    const canView = !isProfileLoading && userProfile && ['Admin', 'HR'].includes(userProfile.role);
    
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
            <Banknote className="h-8 w-8 text-primary" />
            <div>
                <h1 className="text-2xl font-semibold">Finance Dashboard</h1>
                <p className="text-muted-foreground">
                    An overview of the company's financial metrics and budget.
                </p>
            </div>
        </div>
        
        {isLoading ? (
            <Skeleton className="h-[600px] w-full" />
        ) : canView && firestore && userProfile ? (
          <FinanceDashboardContent firestore={firestore} employees={employees} salaries={salaries} expenses={expenses} isLoading={isLoading} userProfile={userProfile} />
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

