
import type { Employee, Attendance, Performance, Content, Leave, Salary } from './types';
import placeholderImages from './placeholder-images.json';

export const employees: Employee[] = [
  { id: 'EMP001', name: 'Alice Johnson', email: 'alice@example.com', avatar: placeholderImages.placeholderImages[0].imageUrl, department: 'Engineering', role: 'Team Leader', status: 'Active', joiningDate: '2022-01-15' },
  { id: 'EMP002', name: 'Bob Williams', email: 'bob@example.com', avatar: placeholderImages.placeholderImages[1].imageUrl, department: 'Engineering', role: 'Employee', status: 'Active', joiningDate: '2022-03-20' },
  { id: 'EMP003', name: 'Charlie Brown', email: 'charlie@example.com', avatar: placeholderImages.placeholderImages[2].imageUrl, department: 'Marketing', role: 'Employee', status: 'Active', joiningDate: '2022-05-10' },
  { id: 'EMP004', name: 'Diana Miller', email: 'diana@example.com', avatar: placeholderImages.placeholderImages[3].imageUrl, department: 'HR', role: 'HR', status: 'Active', joiningDate: '2021-11-01' },
  { id: 'EMP005', name: 'Ethan Davis', email: 'ethan@example.com', avatar: placeholderImages.placeholderImages[4].imageUrl, department: 'Sales', role: 'Employee', status: 'Inactive', joiningDate: '2023-02-28' },
  { id: 'EMP006', name: 'Fiona Garcia', email: 'fiona@example.com', avatar: placeholderImages.placeholderImages[5].imageUrl, department: 'IT', role: 'IT Support', status: 'Active', joiningDate: '2023-04-12' },
  { id: 'EMP007', name: 'George Wilson', email: 'george@example.com', avatar: placeholderImages.placeholderImages[6].imageUrl, department: 'Engineering', role: 'Admin', status: 'Active', joiningDate: '2020-08-19' },
  { id: 'EMP008', name: 'Hannah Moore', email: 'hannah@example.com', avatar: placeholderImages.placeholderImages[7].imageUrl, department: 'Marketing', role: 'Team Leader', status: 'Active', joiningDate: '2021-09-05' },
];

export const attendanceRecords: Attendance[] = [
  { id: 'ATT001', employeeId: 'EMP001', employeeName: 'Alice Johnson', date: '2024-07-29', checkIn: new Date('2024-07-29T09:05:00').toISOString(), checkOut: new Date('2024-07-29T17:30:00').toISOString(), status: 'Present' },
  { id: 'ATT002', employeeId: 'EMP002', employeeName: 'Bob Williams', date: '2024-07-29', checkIn: new Date('2024-07-29T09:00:00').toISOString(), checkOut: new Date('2024-07-29T17:35:00').toISOString(), status: 'Present' },
  { id: 'ATT003', employeeId: 'EMP003', employeeName: 'Charlie Brown', date: '2024-07-29', checkIn: null, checkOut: null, status: 'On Leave' },
  { id: 'ATT004', employeeId: 'EMP004', employeeName: 'Diana Miller', date: '2024-07-29', checkIn: new Date('2024-07-29T08:55:00').toISOString(), checkOut: new Date('2024-07-29T17:25:00').toISOString(), status: 'Present' },
];

export const performanceData: Performance[] = [
    { employeeId: 'EMP001', date: '2024-07-28', rating: 5, notes: 'Exceeded targets on Project X.' },
    { employeeId: 'EMP002', date: '2024-07-28', rating: 4, notes: 'Good progress on assigned tasks.' },
    { employeeId: 'EMP001', date: '2024-07-21', rating: 4, notes: 'Proactive in team meetings.' },
    { employeeId: 'EMP002', date: '2024-07-21', rating: 3, notes: 'Needs to improve documentation.' },
];

export const performanceDataForCharts = [
  { name: 'Jan', 'Alice Johnson': 4.2, 'Bob Williams': 3.8 },
  { name: 'Feb', 'Alice Johnson': 4.5, 'Bob Williams': 4.0 },
  { name: 'Mar', 'Alice Johnson': 4.3, 'Bob Williams': 3.9 },
  { name: 'Apr', 'Alice Johnson': 4.6, 'Bob Williams': 4.1 },
  { name: 'May', 'Alice Johnson': 4.8, 'Bob Williams': 4.3 },
  { name: 'Jun', 'Alice Johnson': 4.7, 'Bob Williams': 4.2 },
];


export const contentLibrary: Content[] = [
  { id: 'CON001', title: 'Employee Handbook', type: 'PDF', category: 'Policy', url: '#', uploadedAt: '2023-01-10', version: 1 },
  { id: 'CON002', title: 'Remote Work Policy', type: 'PDF', category: 'Policy', url: '#', uploadedAt: '2023-05-20', version: 1 },
  { id: 'CON003', title: 'React Best Practices', type: 'Video', category: 'Training', url: '#', uploadedAt: '2024-03-15', version: 1 },
  { id: 'CON004', title: 'Q3 Company All-Hands', type: 'Image', category: 'Notice', url: '#', uploadedAt: '2024-07-01', version: 1 },
  { id: 'CON005', title: 'How to request time-off', type: 'PDF', category: 'FAQ', url: '#', uploadedAt: '2022-11-30', version: 1 },
];

export const leaveRequests: Leave[] = [
  { id: 'LR001', employeeId: 'EMP002', leaveType: 'Annual', startDate: '2024-08-10', endDate: '2024-08-15', status: 'Approved' },
  { id: 'LR002', employeeId: 'EMP003', leaveType: 'Sick', startDate: '2024-08-01', endDate: '2024-08-02', status: 'Approved' },
  { id: 'LR003', employeeId: 'EMP001', leaveType: 'Annual', startDate: '2024-09-01', endDate: '2024-09-05', status: 'Pending' },
  { id: 'LR004', employeeId: 'EMP004', leaveType: 'Maternity', startDate: '2024-10-01', endDate: '2025-01-01', status: 'Pending' },
  { id: 'LR005', employeeId: 'EMP005', leaveType: 'Unpaid', startDate: '2024-07-25', endDate: '2024-07-26', status: 'Rejected' },
];

export const salaryData: Salary[] = [
  { id: 'SAL001', employeeId: 'EMP001', baseSalary: 6000, bonus: 500, deductions: 250 },
  { id: 'SAL002', employeeId: 'EMP002', baseSalary: 5000, bonus: 300, deductions: 200 },
  { id: 'SAL003', employeeId: 'EMP003', baseSalary: 4500, bonus: 0, deductions: 150 },
  { id: 'SAL004', employeeId: 'EMP004', baseSalary: 5500, bonus: 400, deductions: 220 },
  { id: 'SAL005', employeeId: 'EMP006', baseSalary: 5200, bonus: 350, deductions: 210 },
  { id: 'SAL006', employeeId: 'EMP007', baseSalary: 7000, bonus: 1000, deductions: 400 },
];
