
import { performanceData, performanceDataForCharts, employees } from "@/lib/data";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import PerformanceChart from "./components/performance-chart";
import AiSummaryClient from "./components/ai-summary-client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

function getRatingBadge(rating: number) {
  if (rating >= 4.5) return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300">Excellent</Badge>;
  if (rating >= 4) return <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">Good</Badge>;
  if (rating >= 3) return <Badge variant="secondary">Average</Badge>;
  return <Badge variant="destructive">Needs Improvement</Badge>;
}

export default function PerformancePage() {
  const employeePerformanceData = `
- Q1 2024: Met all targets, received positive client feedback on project delivery.
- Q2 2024: Led the "Phoenix" project to successful completion, 2 weeks ahead of schedule.
- Mentorship: Actively mentored two junior developers, improving their productivity by 30%.
- Areas for Improvement: Could be more proactive in inter-departmental communication.
  `;

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Team Performance</CardTitle>
            <CardDescription>
              Average ratings for top-performing employees over the last 6 months.
            </CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <PerformanceChart data={performanceDataForCharts} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>AI-Powered Performance Insights</CardTitle>
            <CardDescription>
              Generate performance insights and suggestions for an employee using AI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AiSummaryClient employees={employees} defaultPerformanceData={employeePerformanceData} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Performance Reviews</CardTitle>
          <CardDescription>Latest task ratings and feedback.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead className="w-[40%]">Notes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performanceData.map((review, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">
                    {employees.find(e => e.id === review.employeeId)?.name}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{review.date}</TableCell>
                  <TableCell>{getRatingBadge(review.rating)}</TableCell>
                  <TableCell className="text-muted-foreground">{review.notes}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

    