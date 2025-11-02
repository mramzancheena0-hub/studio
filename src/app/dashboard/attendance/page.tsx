"use client"

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { attendanceRecords } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function AttendancePage() {
    const [isCheckedIn, setIsCheckedIn] = useState(false);
    const [time, setTime] = useState(new Date());
    const { toast } = useToast();

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleCheckIn = () => {
        setIsCheckedIn(true);
        toast({
            title: "Checked In",
            description: `You checked in at ${new Date().toLocaleTimeString()}.`,
        });
    }

    const handleCheckOut = () => {
        setIsCheckedIn(false);
        toast({
            title: "Checked Out",
            description: `You checked out at ${new Date().toLocaleTimeString()}.`,
        });
    }
    
    const getBadgeVariant = (status: string) => {
        switch(status) {
            case 'Present':
                return 'default'
            case 'On Leave':
                return 'secondary'
            case 'Absent':
                return 'destructive'
            default:
                return 'outline'
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>My Attendance</CardTitle>
                            <CardDescription>Check-in to mark your attendance for today.</CardDescription>
                        </div>
                        <div className="text-right">
                            <p className="font-semibold text-lg">{time.toLocaleTimeString()}</p>
                            <p className="text-sm text-muted-foreground">{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                    {!isCheckedIn ? (
                        <Button size="lg" onClick={handleCheckIn}>Check-in</Button>
                    ) : (
                        <Button size="lg" variant="outline" onClick={handleCheckOut}>Check-out</Button>
                    )}
                    {isCheckedIn && (
                         <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                             <p className="text-sm font-medium">You are currently checked in.</p>
                         </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Team Attendance Log</CardTitle>
                    <CardDescription>Today's attendance report for your team.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Employee</TableHead>
                                <TableHead>Check-in Time</TableHead>
                                <TableHead>Check-out Time</TableHead>
                                <TableHead className="text-right">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {attendanceRecords.map(record => (
                                <TableRow key={record.id}>
                                    <TableCell className="font-medium">{record.employeeName}</TableCell>
                                    <TableCell>{record.checkIn || 'N/A'}</TableCell>
                                    <TableCell>{record.checkOut || 'N/A'}</TableCell>
                                    <TableCell className="text-right">
                                        <Badge variant={getBadgeVariant(record.status)}>
                                            {record.status}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
