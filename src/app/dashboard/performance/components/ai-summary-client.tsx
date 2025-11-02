
"use client"

import { useState } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Loader2, Sparkles } from "lucide-react"
import { getAiSummary } from "@/app/actions"
import type { Employee } from "@/lib/types"

type AiSummaryClientProps = {
    employees: Employee[];
    defaultPerformanceData: string;
};

export default function AiSummaryClient({ employees, defaultPerformanceData }: AiSummaryClientProps) {
    const [selectedEmployeeId, setSelectedEmployeeId] = useState(employees[0]?.id || "");
    const [performanceData, setPerformanceData] = useState(defaultPerformanceData);
    const [insights, setInsights] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");
        setInsights("");

        const selectedEmployee = employees.find(emp => emp.id === selectedEmployeeId);
        if (!selectedEmployee) {
            setError("Please select a valid employee.");
            setIsLoading(false);
            return;
        }

        const result = await getAiSummary({
            employeeId: selectedEmployee.id,
            employeeName: selectedEmployee.name,
            performanceData: performanceData
        });

        if (result.success && result.insights) {
            setInsights(result.insights);
        } else {
            setError(result.error || "An unknown error occurred.");
        }
        setIsLoading(false);
    }
    
    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="employee-select">Employee</Label>
                <Select value={selectedEmployeeId} onValueChange={setSelectedEmployeeId}>
                    <SelectTrigger id="employee-select">
                        <SelectValue placeholder="Select an employee" />
                    </SelectTrigger>
                    <SelectContent>
                        {employees.map(employee => (
                            <SelectItem key={employee.id} value={employee.id}>
                                {employee.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <Label htmlFor="performance-data">Performance Data</Label>
                <Textarea
                    id="performance-data"
                    value={performanceData}
                    onChange={(e) => setPerformanceData(e.target.value)}
                    rows={6}
                    placeholder="Enter employee performance data here..."
                />
            </div>

            <Button type="submit" disabled={isLoading || !performanceData} className="w-full">
                {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <Sparkles className="mr-2 h-4 w-4" />
                )}
                Generate Insights
            </Button>
            
            {error && (
                <Alert variant="destructive">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            )}

            {insights && (
                <Alert className="border-primary/50">
                     <Sparkles className="h-4 w-4 text-primary" />
                    <AlertTitle className="text-primary">AI Performance Insights</AlertTitle>
                    <AlertDescription className="whitespace-pre-wrap leading-relaxed">{insights}</AlertDescription>
                </Alert>
            )}
        </form>
    )
}
