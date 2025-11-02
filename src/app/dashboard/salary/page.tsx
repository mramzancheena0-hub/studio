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
import { employees, salaryData } from "@/lib/data"

export default function SalaryPage() {

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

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
            {salaryData.map((salary) => {
              const employee = employees.find(e => e.id === salary.employeeId);
              if (!employee) return null;

              const netSalary = salary.baseSalary + salary.bonus - salary.deductions;

              return (
                <TableRow key={salary.id}>
                  <TableCell className="font-medium">{employee.name}</TableCell>
                  <TableCell>{formatCurrency(salary.baseSalary)}</TableCell>
                  <TableCell>{formatCurrency(salary.bonus)}</TableCell>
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
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )})}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
